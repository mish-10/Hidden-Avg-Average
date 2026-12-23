import { useEffect, useState } from 'react';
import { Building2, Compass, Eye, EyeOff, ShieldCheck, X } from 'lucide-react';
import type { UserRole } from '../types';

interface AuthModalProps {
  open: boolean;
  initialRole?: UserRole;
  onClose: () => void;
  onGoogleSignIn: (role: UserRole) => Promise<void>;
  onEmailSignIn: (role: UserRole, email: string, password: string) => Promise<void>;
  onEmailSignUp: (
    role: UserRole,
    fullName: string,
    email: string,
    password: string,
  ) => Promise<void>;
  onPasswordReset: (email: string) => Promise<void>;
  errorMessage?: string | null;
  noticeMessage?: string | null;
  onClearMessages?: () => void;
  loading?: boolean;
}

const ROLE_OPTIONS: Array<{
  role: UserRole;
  title: string;
  shortLabel: string;
  description: string;
  icon: typeof Compass;
}> = [
  {
    role: 'athlete',
    title: 'Athlete',
    shortLabel: 'Athlete',
    description:
      'Build your sports profile, discover academies, get AI matches, and apply to trials.',
    icon: ShieldCheck,
  },
  {
    role: 'academy',
    title: 'Academy / Coach',
    shortLabel: 'Academy / Coach',
    description:
      'Publish your academy profile, announce selection trials, and review applicants.',
    icon: Building2,
  },
  {
    role: 'scout',
    title: 'Scout / Recruiter',
    shortLabel: 'Scout / Recruiter',
    description:
      'Browse public grassroots athlete profiles by sport and town, and shortlist candidates.',
    icon: Eye,
  },
];

export function AuthModal({
  open,
  initialRole = 'athlete',
  onClose,
  onGoogleSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onPasswordReset,
  errorMessage,
  noticeMessage,
  onClearMessages,
  loading = false,
}: AuthModalProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedRole(initialRole);
      setPassword('');
    }
  }, [open, initialRole]);

  if (!open) return null;

  const selectedRoleLabel =
    ROLE_OPTIONS.find((r) => r.role === selectedRole)?.shortLabel || 'Athlete';

  const handleModeChange = (nextMode: 'signin' | 'signup') => {
    setMode(nextMode);
    onClearMessages?.();
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (mode === 'signup') {
      await onEmailSignUp(selectedRole, fullName.trim(), trimmedEmail, password);
    } else {
      await onEmailSignIn(selectedRole, trimmedEmail, password);
    }
  };

  const handleForgotClick = async () => {
    await onPasswordReset(email.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F1915]/55 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-lg my-auto bg-[#FBF7F0] border border-[#E6DCCB] rounded-xl p-6 sm:p-7 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium tracking-wider uppercase text-[#9A3412]">
              Community Access
            </p>
            <h2 id="auth-modal-title" className="font-editorial text-2xl sm:text-3xl text-[#1F1915]">
              {mode === 'signup' ? 'Create KHELSETU Account' : 'Sign In to KHELSETU'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#4F433A] hover:bg-[#F3ECE0] rounded-lg cursor-pointer"
            aria-label="Close sign in dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step 1: Select Role */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#4F433A]">1. Choose your workspace role:</p>
          <div className="grid grid-cols-1 gap-2">
            {ROLE_OPTIONS.map((option) => {
              const Icon = option.icon;
              const active = selectedRole === option.role;
              return (
                <button
                  key={option.role}
                  type="button"
                  onClick={() => setSelectedRole(option.role)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer flex items-start gap-3 ${
                    active
                      ? 'bg-[#FFF1E8] border-[#C2410C] text-[#1F1915]'
                      : 'bg-white border-[#E6DCCB] text-[#4F433A] hover:border-[#C7B8A2]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 mt-0.5 shrink-0 ${active ? 'text-[#C2410C]' : 'text-[#76665A]'}`}
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#1F1915]">{option.title}</p>
                    <p className="text-xs leading-snug text-[#5F5044]">{option.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mode toggle */}
        <div className="grid grid-cols-2 p-1 bg-[#F3ECE0] border border-[#E6DCCB] rounded-lg">
          <button
            type="button"
            onClick={() => handleModeChange('signin')}
            className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'signin'
                ? 'bg-white text-[#1F1915] shadow-xs'
                : 'text-[#5F5044] hover:text-[#1F1915]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('signup')}
            className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'signup'
                ? 'bg-white text-[#1F1915] shadow-xs'
                : 'text-[#5F5044] hover:text-[#1F1915]'
            }`}
          >
            Create Account
          </button>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] leading-relaxed"
          >
            {errorMessage}
          </div>
        ) : null}

        {noticeMessage ? (
          <div
            role="status"
            className="p-3 rounded-lg bg-[#EBF5F0] border border-[#B7DEC9] text-xs text-[#1E4D3B] leading-relaxed"
          >
            {noticeMessage}
          </div>
        ) : null}

        {/* Email / Password Form */}
        <form onSubmit={handleEmailSubmit} className="space-y-3">
          {mode === 'signup' ? (
            <div>
              <label htmlFor="auth-full-name" className="block text-xs font-medium text-[#1F1915] mb-1">
                Full Name
              </label>
              <input
                id="auth-full-name"
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Priya Nair or Coach Rajesh Kumar"
                className="w-full px-3 py-2 text-sm bg-white border border-[#E6DCCB] rounded-lg focus:outline-none focus:border-[#C2410C]"
              />
            </div>
          ) : null}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#1F1915] mb-1">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3 py-2 text-sm bg-white border border-[#E6DCCB] rounded-lg focus:outline-none focus:border-[#C2410C]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="auth-password" className="block text-xs font-medium text-[#1F1915]">
                Password
              </label>
              {mode === 'signin' ? (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleForgotClick}
                  className="text-xs font-medium text-[#9A3412] hover:underline cursor-pointer disabled:opacity-60"
                >
                  Forgot password?
                </button>
              ) : null}
            </div>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={mode === 'signup' ? 6 : 1}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                className="w-full px-3 py-2 pr-10 text-sm bg-white border border-[#E6DCCB] rounded-lg focus:outline-none focus:border-[#C2410C]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#76665A] hover:text-[#1F1915] cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-5 bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {loading
              ? 'Please wait...'
              : mode === 'signup'
                ? `Create ${selectedRoleLabel} Account`
                : `Sign In as ${selectedRoleLabel}`}
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#76665A]">
          <div className="h-px flex-1 bg-[#E6DCCB]" />
          <span>or</span>
          <div className="h-px flex-1 bg-[#E6DCCB]" />
        </div>

        {/* Google Sign-In */}
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={() => onGoogleSignIn(selectedRole)}
            className="w-full py-2.5 px-5 bg-white hover:bg-[#F3ECE0] disabled:opacity-60 border border-[#D4C5AF] text-[#1F1915] text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {loading ? 'Signing in...' : `Continue with Google as ${selectedRoleLabel}`}
          </button>
          <p className="text-[11px] text-[#76665A] leading-relaxed text-center">
            Email/Password accounts must verify their email link before saving records to Firestore.
            Athletes under 18 require guardian approval for public profiles.
          </p>
        </div>
      </div>
    </div>
  );
}
