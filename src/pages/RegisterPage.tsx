import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import FormField from '../components/FormField';
import { register } from '../api/auth';
import { ApiError } from '../api/client';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { loggedIn } from '../store/slices/authSlice';
import {
  checkEmail,
  checkName,
  checkNewPassword,
  isValid,
  serverFieldErrors,
  type Errors,
} from '../utils/validation';

type RegisterForm = { name: string; email: string; password: string; confirm: string };

function validateRegister(form: RegisterForm): Errors<RegisterForm> {
  return {
    name: checkName(form.name),
    email: checkEmail(form.email),
    password: checkNewPassword(form.password),
    confirm: form.confirm === form.password ? undefined : 'Passwords do not match',
  };
}

function RegisterPage() {
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();
  const location = useLocation();
  const from: string = location.state?.from ?? '/';

  const [form, setForm] = useState<RegisterForm>({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Errors<RegisterForm>>({});
  const [submitted, setSubmitted] = useState(false);

  const mutation = useMutation({
    mutationFn: () => register(form.name.trim(), form.email.trim(), form.password),
    // Once the user is in the store, the check below sends them on to `from`.
    onSuccess: (data) => dispatch(loggedIn(data)),
    onError: (error) => {
      if (error instanceof ApiError && error.status === 400) {
        setErrors(serverFieldErrors<RegisterForm>(error.details));
      }
      if (error instanceof ApiError && error.status === 409) {
        setErrors({ email: error.message });
      }
    },
  });

  if (user) return <Navigate to={from} replace />;

  const update = (field: keyof RegisterForm, value: string) => {
    const next = { ...form, [field]: value };
    setForm(next);
    if (submitted) setErrors(validateRegister(next));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    const found = validateRegister(form);
    setErrors(found);
    if (isValid(found)) mutation.mutate();
  };

  // Errors that belong to no field (e.g. server unreachable).
  const generalError =
    mutation.isError && !(mutation.error instanceof ApiError && [400, 409].includes(mutation.error.status))
      ? mutation.error.message
      : null;

  return (
    <div className="content flex justify-center">
      <form className="card w-full max-w-md space-y-5" onSubmit={handleSubmit} noValidate>
        <div>
          <h2 className="text-2xl font-extrabold">Create an account</h2>
          <p className="mt-1 text-sm text-gray-text">Sign up to order pizza and follow your deliveries.</p>
        </div>

        <FormField
          label="Name"
          name="name"
          autoComplete="name"
          maxLength={100}
          value={form.name}
          error={errors.name}
          onChange={(event) => update('name', event.target.value)}
        />
        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          error={errors.email}
          onChange={(event) => update('email', event.target.value)}
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          maxLength={72}
          hint="At least 8 characters, with a letter and a number."
          value={form.password}
          error={errors.password}
          onChange={(event) => update('password', event.target.value)}
        />
        <FormField
          label="Confirm password"
          name="confirm"
          type="password"
          autoComplete="new-password"
          value={form.confirm}
          error={errors.confirm}
          onChange={(event) => update('confirm', event.target.value)}
        />

        {generalError && (
          <p className="alert-error" role="alert">
            {generalError}
          </p>
        )}

        <button type="submit" className="btn-primary w-full" disabled={mutation.isPending}>
          {mutation.isPending ? 'Creating account…' : 'Sign up'}
        </button>

        <p className="text-center text-sm text-gray-text">
          Already have an account?{' '}
          <Link to="/login" state={{ from }} className="font-semibold text-orange hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}

export default RegisterPage;
