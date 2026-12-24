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
  onEnterDemo?: (role: UserRole) => void;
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
  onEnterDemo,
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14261E]/55 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-lg my-auto bg-[#F5F6F2] border border-[#D4DDD4] rounded-xl p-6 sm:p-7 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium tracking-wider uppercase text-[#14532D]">
              Community Access
            </p>
            <h2 id="auth-modal-title" className="font-editorial text-2xl sm:text-3xl text-[#14261E]">
              {mode === 'signup' ? 'Create KHELSETU Account' : 'Sign In to KHELSETU'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#37443D] hover:bg-[#EAEFE9] rounded-lg cursor-pointer"
            aria-label="Close sign in dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step 1: Select Role */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#37443D]">1. Choose your workspace role:</p>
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
                      ? 'bg-[#ECFDF3] border-[#166534] text-[#14261E]'
                      : 'bg-white border-[#D4DDD4] text-[#37443D] hover:border-[#B2C2B2]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 mt-0.5 shrink-0 ${active ? 'text-[#166534]' : 'text-[#5D6B63]'}`}
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#14261E]">{option.title}</p>
                    <p className="text-xs leading-snug text-[#4D5C54]">{option.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mode toggle */}
        <div className="grid grid-cols-2 p-1 bg-[#EAEFE9] border border-[#D4DDD4] rounded-lg">
          <button
            type="button"
            onClick={() => handleModeChange('signin')}
            className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'signin'
                ? 'bg-white text-[#14261E] shadow-xs'
                : 'text-[#4D5C54] hover:text-[#14261E]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('signup')}
            className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'signup'
                ? 'bg-white text-[#14261E] shadow-xs'
                : 'text-[#4D5C54] hover:text-[#14261E]'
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
              <label htmlFor="auth-full-name" className="block text-xs font-medium text-[#14261E] mb-1">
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
                className="w-full px-3 py-2 text-sm bg-white border border-[#D4DDD4] rounded-lg focus:outline-none focus:border-[#166534]"
              />
            </div>
          ) : null}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#14261E] mb-1">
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
              className="w-full px-3 py-2 text-sm bg-white border border-[#D4DDD4] rounded-lg focus:outline-none focus:border-[#166534]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="auth-password" className="block text-xs font-medium text-[#14261E]">
                Password
              </label>
              {mode === 'signin' ? (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleForgotClick}
                  className="text-xs font-medium text-[#14532D] hover:underline cursor-pointer disabled:opacity-60"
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
                className="w-full px-3 py-2 pr-10 text-sm bg-white border border-[#D4DDD4] rounded-lg focus:outline-none focus:border-[#166534]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5D6B63] hover:text-[#14261E] cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-5 bg-[#166534] hover:bg-[#14532D] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {loading
              ? 'Please wait...'
              : mode === 'signup'
                ? `Create ${selectedRoleLabel} Account`
                : `Sign In as ${selectedRoleLabel}`}
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#5D6B63]">
          <div className="h-px flex-1 bg-[#D4DDD4]" />
          <span>or</span>
          <div className="h-px flex-1 bg-[#D4DDD4]" />
        </div>

        {/* Google Sign-In */}
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={() => onGoogleSignIn(selectedRole)}
            className="w-full py-2.5 px-5 bg-white hover:bg-[#EAEFE9] disabled:opacity-60 border border-[#C0CCC0] text-[#14261E] text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {loading ? 'Signing in...' : `Continue with Google as ${selectedRoleLabel}`}
          </button>

          {onEnterDemo ? (
            <div className="pt-2 border-t border-[#D4DDD4] space-y-2">
              <div className="space-y-0.5 text-center">
                <p className="text-[11px] font-semibold tracking-wider uppercase text-[#14532D]">
                  Instant Demo Preview (No Login Needed)
                </p>
                <p className="text-[11px] text-[#5D6B63]">
                  Explores a local browser sandbox with pre-filled sample data — does not sync to Firebase.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { role: 'athlete', label: 'Demo Athlete' },
                    { role: 'academy', label: 'Demo Academy' },
                    { role: 'scout', label: 'Demo Scout' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => onEnterDemo(item.role)}
                    className="py-2 px-2 text-xs font-semibold bg-[#ECFDF3] hover:bg-[#D1FAE5] border border-[#B7E4C7] text-[#14532D] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <p className="text-[11px] text-[#5D6B63] leading-relaxed text-center">
            Real Email/Password accounts require enabling the provider in Firebase Console and
            verifying the email link before writing to Firestore.
          </p>
        </div>
      </div>
    </div>
  );
}
