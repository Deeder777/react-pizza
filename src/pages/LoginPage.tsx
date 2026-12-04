import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import FormField from '../components/FormField';
import { login } from '../api/auth';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { loggedIn } from '../store/slices/authSlice';
import { checkEmail, isValid, type Errors } from '../utils/validation';

type LoginForm = { email: string; password: string };

function validateLogin(form: LoginForm): Errors<LoginForm> {
  return {
    email: checkEmail(form.email),
    password: form.password ? undefined : 'Password is required',
  };
}

function LoginPage() {
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();
  const location = useLocation();
  // Where to go after logging in: the page that sent us here, or the menu.
  const from: string = location.state?.from ?? '/';

  const [form, setForm] = useState<LoginForm>({ email: '', password: '' });
  const [errors, setErrors] = useState<Errors<LoginForm>>({});

  const mutation = useMutation({
    mutationFn: () => login(form.email.trim(), form.password),
    // Once the user is in the store, the check below sends them on to `from`.
    onSuccess: (data) => dispatch(loggedIn(data)),
  });

  if (user) return <Navigate to={from} replace />;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const found = validateLogin(form);
    setErrors(found);
    if (isValid(found)) mutation.mutate();
  };

  return (
    <div className="content flex justify-center">
      <form className="card w-full max-w-md space-y-5" onSubmit={handleSubmit} noValidate>
        <div>
          <h2 className="text-2xl font-extrabold">Log in</h2>
          <p className="mt-1 text-sm text-gray-text">Welcome back! Log in to place and track your orders.</p>
        </div>

        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          error={errors.email}
          onChange={(event) => setForm({ ...form, email: event.target.value })}
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={form.password}
          error={errors.password}
          onChange={(event) => setForm({ ...form, password: event.target.value })}
        />

        {mutation.isError && (
          <p className="alert-error" role="alert">
            {mutation.error.message}
          </p>
        )}

        <button type="submit" className="btn-primary w-full" disabled={mutation.isPending}>
          {mutation.isPending ? 'Logging in…' : 'Log in'}
        </button>

        <p className="text-center text-sm text-gray-text">
          No account yet?{' '}
          <Link to="/register" state={{ from }} className="font-semibold text-orange hover:underline">
            Sign up
          </Link>
        </p>
      </form>
    </div>
  );
}

export default LoginPage;
