import { collection, doc, limit, onSnapshot, query, runTransaction, serverTimestamp, where } from 'firebase/firestore';
import { db, auth } from './firebase';
import { WorkflowError } from '../utils/requestError';

export const reportReasons = ['Food safety concern', 'Misleading information', 'Abusive conduct', 'Suspected fraud', 'Other'];
export const decisions = {
  dismissed: ['Insufficient evidence', 'No violation found', 'Already addressed'],
  suspended: ['Food safety concern', 'Misleading information', 'Abusive conduct', 'Suspected fraud'],
  reinstated: ['Issue corrected', 'Review overturned'],
};

const lockRef = (uid, kind, target) => doc(db, 'reportLocks', uid, 'targets', kind + '_' + target);

export async function submitReport({ kind, target, subject, name, reason, details }) {
  const reporter = auth.currentUser.uid;
  const lock = lockRef(reporter, kind, target);
  const ref = doc(collection(db, 'reports'));
  await runTransaction(db, async tx => {
    if ((await tx.get(lock)).exists()) throw new WorkflowError('You already have an open report for this item.');
    tx.set(lock, { reportId: ref.id });
    tx.set(ref, { kind, target, subject, name, reporter, reason, details: details.trim(),
      status: 'open', createdAt: serverTimestamp() });
  });
  return ref.id;
}

export function subscribeReports(key, receive, fail) {
  const [, status, count] = JSON.parse(key);
  const source = query(collection(db, 'reports'), where('status', '==', status), limit(count));
  return onSnapshot(source, snapshot => receive(snapshot.docs.map(item => ({ ...item.data(), id: item.id }))), fail);
}

export function subscribeSuspension(uid, receive, fail) {
  return onSnapshot(doc(db, 'suspensions', uid), snapshot => receive(snapshot.exists() ? [snapshot.data()] : []), fail);
}

export async function decideReport(id, status, reason) {
  if (!decisions[status]?.includes(reason)) throw new WorkflowError('Choose a decision reason.');
  const ref = doc(db, 'reports', id);
  const restore = status === 'reinstated';
  const reviewer = auth.currentUser.uid;
  await runTransaction(db, async tx => {
    const report = (await tx.get(ref)).data();
    if (report?.status !== (restore ? 'suspended' : 'open')) throw new WorkflowError('This report has already changed.');
    const suspension = doc(db, 'suspensions', report.subject);
    if (status === 'suspended' && (await tx.get(suspension)).exists()) {
      throw new WorkflowError('This account is already suspended. Review the existing decision.');
    }
    function notify(userId, type, message) {
      tx.set(doc(db, 'notifications', type + '_' + id), {
        userId, type, message, reportId: id, createdAt: serverTimestamp(), isRead: false,
      });
    }
    if (restore) {
      tx.delete(suspension);
      tx.update(ref, { status, restoredBy: reviewer, restoredAt: serverTimestamp(), restoreReason: reason });
      notify(report.subject, 'account_restored', 'Your account has been reinstated. ' + reason + '.');
    } else {
      tx.delete(lockRef(report.reporter, report.kind, report.target));
      tx.update(ref, { status, reviewedBy: reviewer, reviewedAt: serverTimestamp(), decision: reason });
      notify(report.reporter, 'report_reviewed', 'An admin reviewed your report about ' + report.name + '. ' +
        (status === 'suspended' ? 'Action was taken.' : reason + '.'));
      if (status === 'suspended') {
        tx.set(suspension, { reportId: id, reason, createdAt: serverTimestamp() });
        notify(report.subject, 'account_suspended', 'Your account has been suspended. ' + reason + '.');
      }
    }
  });
}
