import PickupPreview from '../components/PickupPreview';
import DemoLauncher from '../components/DemoLauncher';
import CommunitySummary from '../components/dashboard/CommunitySummary';
import { useState } from 'react';
import {
  ArrowRight, Leaf, Clock,
  MapPin, Shield, TrendingUp
} from 'lucide-react';
import Button from '../components/common/Button';
import { ROUTES, dashboardFor } from '../utils/constants';
import useAuth from '../hooks/useAuth';

const HOW_IT_WORKS_RESTAURANT = [
  { step: '01', title: 'Sign up as a Restaurant',  description: 'Create your account and set up your restaurant profile in under 2 minutes.'                     },
  { step: '02', title: 'Post surplus food',         description: 'List food with quantity, pickup window, and expiry time. Include pickup instructions.'    },
  { step: '03', title: 'NGO claims & collects',     description: 'An NGO in your city claims the listing and arrives during the pickup window.'                    },
  { step: '04', title: 'Verify the handoff',         description: 'Generate a pickup code for the NGO to scan or enter at collection.'                          },
];

const HOW_IT_WORKS_NGO = [
  { step: '01', title: 'Sign up as an NGO',         description: 'Register your organization and choose your city to see relevant listings.'                       },
  { step: '02', title: 'Browse available food',     description: 'See real-time listings from restaurants in your city with quantity and pickup times.'             },
  { step: '03', title: 'Claim a listing',           description: 'One click to claim. The restaurant is notified immediately.'                                     },
  { step: '04', title: 'Collect & distribute',      description: 'Enter the restaurant’s pickup code to confirm collection.'                    },
];

const FEATURES = [
  { icon: Clock,     title: 'Real-time listings',  description: 'Food listings appear the moment a restaurant posts them. No delays, no refresh needed.'           },
  { icon: MapPin,    title: 'City-based matching',  description: 'NGOs only see listings from restaurants in their city — no wasted trips.'                        },
  { icon: Shield,    title: 'NGO verification',     description: 'Look for the verified badge on NGO profiles reviewed by FoodBridge admins.'                             },
  { icon: TrendingUp,title: 'Impact tracking',      description: 'Both sides see their cumulative impact — kilograms collected, estimated meals and completed pickups.'           },
];

// Sub-components — each needs dark classes since they render on light sections
const StepCard = ({ step, title, description }) => (
  <div className="flex gap-4">
    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 font-bold text-sm flex items-center justify-center">
      {step}
    </div>
    <div>
      <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-1">{title}</h3>
      <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">{description}</p>
    </div>
  </div>
);

const FeatureCard = ({ icon: Icon, title, description }) => (
  <div className="p-6 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow">
    <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center mb-4">
      <Icon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
    </div>
    <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-2">{title}</h3>
    <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">{description}</p>
  </div>
);

const Landing = () => {
  const [activeRole, setActiveRole] = useState('restaurant');
  const { currentUser, role } = useAuth();
  const ctaPath = currentUser
    ? dashboardFor(role)
    : ROUTES.SIGNUP;
  const steps = activeRole === 'restaurant' ? HOW_IT_WORKS_RESTAURANT : HOW_IT_WORKS_NGO;

  return (
    <div className="bg-slate-50 dark:bg-slate-900">

      <section className="bg-linear-to-br from-emerald-950 via-emerald-900 to-teal-800 text-white dark:from-slate-950 dark:via-emerald-950 dark:to-teal-950">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pt-12 pb-20 sm:px-8 lg:grid-cols-[1.25fr_1fr] lg:gap-16 lg:pt-16 lg:pb-24">
          <div>
            <p className="mb-5 flex items-center gap-2 text-sm font-semibold text-emerald-200">
              <Leaf size={18} aria-hidden="true" /> Food sharing across India
            </p>
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl lg:text-5xl xl:text-6xl leading-[1.08]">
              Share surplus food <span className="block text-orange-200">in your city.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-emerald-50">
              Restaurants post extra meals. Nearby NGOs reserve them, arrange a pickup and verify the handoff.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <DemoLauncher />
              <Button to={ctaPath} variant="ghost" size="lg" icon={ArrowRight} iconPosition="right"
                className="border border-white/60 text-white! hover:bg-white/10!">
                {currentUser ? 'Go to Dashboard' : 'Get Started Free'}
              </Button>
            </div>
            <p className="mt-4 text-sm text-emerald-100">
              No sign-in needed for the demo. <a href="#how-it-works" className="underline underline-offset-4">How it works</a>
            </p>
          </div>
          <PickupPreview />
        </div>
      </section>

      {/* STATS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
        <CommunitySummary />
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" tabIndex={-1} className="scroll-mt-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 mb-4">How FoodBridge works</h2>
          <p className="text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
            A simple four-step process that takes food from kitchen surplus to community plate in hours, not days.
          </p>
        </div>

        {/* Role toggle */}
        <div className="flex justify-center mb-10">
          <div className="inline-flex max-w-full bg-slate-100 dark:bg-slate-800 rounded-xl p-1">
            {[
              { key: 'restaurant', label: '🍽 For Restaurants' },
              { key: 'ngo',        label: '🤝 For NGOs'        },
            ].map(({ key, label }) => (
              <button
                key={key}
                aria-pressed={activeRole === key}
                onClick={() => setActiveRole(key)}
                className={`px-2 sm:px-5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeRole === key
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-8 max-w-3xl mx-auto">
          {steps.map((step, index) => <StepCard key={index} {...step} />)}
        </div>
      </section>

      {/* FEATURES */}
      <section className="bg-white dark:bg-slate-800/50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 mb-4">Tools for every pickup</h2>
            <p className="text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
              Find nearby donations, check availability and track completed pickups.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURES.map((feature) => <FeatureCard key={feature.title} {...feature} />)}
          </div>
        </div>
      </section>

      <section className="bg-emerald-900 py-16 dark:bg-emerald-950">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-white">
          <h2 className="text-3xl sm:text-4xl font-extrabold mb-4">Join FoodBridge</h2>
          <p className="text-emerald-100 text-lg mb-8 max-w-xl mx-auto">Choose the account that fits your organization. Both are free.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button to={`${ROUTES.SIGNUP}?role=restaurant`} size="lg" className="bg-emerald-700 text-white border border-emerald-500 hover:bg-emerald-800" icon={ArrowRight} iconPosition="right">
                Sign up as a restaurant
              </Button>
            <Button to={`${ROUTES.SIGNUP}?role=ngo`} size="lg" className="bg-emerald-700 text-white border border-emerald-500 hover:bg-emerald-800" icon={ArrowRight} iconPosition="right">
                Sign up as an NGO
              </Button>
          </div>
          <p className="text-emerald-200 text-sm mt-6">Share surplus food or find a pickup near you.</p>
        </div>
      </section>
    </div>
  );
};

export default Landing;