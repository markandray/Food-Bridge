import { Link, useLocation } from 'react-router-dom';
import {
  HandHeart, LayoutDashboard, PlusCircle, ClipboardList,
  History, Search, Package, BarChart2, ShieldCheck
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import { ROLES, ROUTES } from '../../utils/constants';

const cn = (...classes) => classes.filter(Boolean).join(' ');

const Sidebar = () => {
  const { role, userProfile } = useAuth();
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  const restaurantLinks = [
    { to: ROUTES.RESTAURANT_DASHBOARD,        label: 'Dashboard',       icon: LayoutDashboard },
    { to: ROUTES.RESTAURANT_POST_FOOD,        label: 'Post Food',       icon: PlusCircle      },
    { to: ROUTES.RESTAURANT_MANAGE_LISTINGS,  label: 'Manage Listings', icon: ClipboardList   },
    { to: ROUTES.FOOD_REQUESTS, label: 'Requests', icon: HandHeart },
    { to: ROUTES.RESTAURANT_DONATION_HISTORY, label: 'Donation History',icon: History         },
    { to: ROUTES.RESTAURANT_ANALYTICS,        label: 'Analytics',       icon: BarChart2       },
  ];

  const ngoLinks = [
    { to: ROUTES.NGO_DASHBOARD,       label: 'Dashboard',     icon: LayoutDashboard },
    { to: ROUTES.NGO_BROWSE_LISTINGS, label: 'Browse Listings',icon: Search         },
    { to: ROUTES.NGO_CLAIMED_PICKUPS, label: 'Claimed Pickups',icon: Package        },
    { to: ROUTES.FOOD_REQUESTS, label: 'Requests', icon: HandHeart },
    { to: ROUTES.NGO_PICKUP_HISTORY,  label: 'Pickup History', icon: History        },
  ];

  const adminLinks = [
    { to: ROUTES.ADMIN_DASHBOARD, label: 'Verification', icon: ShieldCheck },
  ];

  const links =
    role === ROLES.RESTAURANT ? restaurantLinks :
    role === ROLES.ADMIN      ? adminLinks      :
    ngoLinks;
  return (
    <aside className="hidden lg:flex flex-col w-60 shrink-0 sticky top-16 self-start max-h-[calc(100dvh-4rem)] overflow-y-auto bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-700 min-h-[calc(100dvh-4rem)] pt-6 pb-8 px-4">
      {/* User info */}
      <div className="mb-5 rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
        <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
          {userProfile?.name || 'User'}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 capitalize mt-0.5">
          {role === ROLES.RESTAURANT ? 'Restaurant' :
           role === ROLES.ADMIN      ? 'Admin'      :
           'NGO'}
        </p>
      </div>

      {/* Navigation */}
      <nav aria-label="Workspace" className="flex flex-col gap-1">
        {links.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            aria-current={isActive(to) ? 'page' : undefined}
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
              isActive(to)
                ? 'bg-emerald-900 text-white shadow-sm dark:bg-emerald-800'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            )}
          >
            <Icon className={cn(
              'h-4 w-4',
              isActive(to)
                ? 'text-emerald-200'
                : 'text-slate-400 dark:text-slate-500'
            )} />
            {label}
          </Link>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
