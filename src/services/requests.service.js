import {
  addDoc, collection, deleteDoc, doc, onSnapshot, query, serverTimestamp,
  setDoc, Timestamp, updateDoc, where,
} from 'firebase/firestore';
import { db } from './firebase';

const requests = collection(db, 'foodRequests');
const offerRef = (id, restaurant) => doc(requests, id, 'offers', restaurant);
const unpack = snap => snap.docs.map(item => ({ ...item.data(), id: item.id }));

export function publishRequest(values, ngo) {
  return addDoc(requests, {
    ngoId: ngo.uid, ngoName: ngo.name, city: values.city, foodName: values.foodName.trim(),
    quantity: Number(values.quantity), unit: values.unit, neededBy: Timestamp.fromDate(new Date(values.neededBy)),
    status: 'open', createdAt: serverTimestamp(),
  });
}

export function closeRequest(id) {
  return updateDoc(doc(requests, id), { status: 'closed', closedAt: serverTimestamp() });
}

export function subscribeRequests(key, receive, fail) {
  const [field, value] = JSON.parse(key);
  const source = query(requests, where(field, '==', value), where('status', '==', 'open'),
    where('neededBy', '>', Timestamp.now()));
  return onSnapshot(source, snap => receive(unpack(snap)), fail);
}

export function subscribeOffers(id, receive, fail) {
  return onSnapshot(collection(requests, id, 'offers'), snap => receive(unpack(snap)), fail);
}

export function subscribeMyOffer(key, receive, fail) {
  const [id, restaurant] = JSON.parse(key);
  return onSnapshot(offerRef(id, restaurant), snap => receive(snap.exists() ? [snap.data()] : []), fail);
}

export function subscribeOfferedListing(id, receive, fail) {
  return onSnapshot(doc(db, 'listings', id), snap => receive(snap.exists() ? [snap.data()] : []), fail);
}

export function sendOffer(id, listing, restaurant) {
  return setDoc(offerRef(id, restaurant), {
    listingId: listing.id, version: listing.updatedAt ?? listing.createdAt, sentAt: serverTimestamp(),
  });
}

export function withdrawOffer(id, restaurant) {
  return deleteDoc(offerRef(id, restaurant));
}

export function subscribeAvailableDonations(restaurantId, receive, fail) {
  const source = query(collection(db, 'listings'), where('restaurantId', '==', restaurantId),
    where('status', '==', 'available'));
  return onSnapshot(source, snap => receive(unpack(snap)), fail);
}
