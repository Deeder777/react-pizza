import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import FormField from '../components/FormField';
import { updateMe } from '../api/auth';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { userUpdated } from '../store/slices/authSlice';
import { formatDate } from '../utils/format';
import { checkName } from '../utils/validation';

function ProfilePage() {
  const user = useAppSelector((state) => state.auth.user)!; // page is behind RequireAuth
  const dispatch = useAppDispatch();
  const [name, setName] = useState(user.name);
  const [error, setError] = useState<string>();

  const mutation = useMutation({
    mutationFn: updateMe,
    onSuccess: (updated) => dispatch(userUpdated(updated)),
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const problem = checkName(name);
    setError(problem);
    if (!problem) mutation.mutate(name.trim());
  };

  return (
    <div className="content">
      <h2 className="page-title">My profile</h2>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="card">
          <h3 className="mb-4 text-lg font-bold">Account</h3>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-gray-text">Email</dt>
              <dd className="font-semibold">{user.email}</dd>
            </div>
            <div>
              <dt className="text-gray-text">Account type</dt>
              <dd className="font-semibold capitalize">{user.role}</dd>
            </div>
            <div>
              <dt className="text-gray-text">Member since</dt>
              <dd className="font-semibold">{formatDate(user.createdAt)}</dd>
            </div>
          </dl>
        </section>

        <form className="card space-y-4" onSubmit={handleSubmit} noValidate>
          <h3 className="text-lg font-bold">Change your name</h3>
          <FormField
            label="Display name"
            name="name"
            maxLength={100}
            value={name}
            error={error}
            onChange={(event) => {
              setName(event.target.value);
              mutation.reset();
            }}
          />
          {mutation.isSuccess && (
            <p className="alert-success" role="status">
              Your name has been updated.
            </p>
          )}
          {mutation.isError && (
            <p className="alert-error" role="alert">
              {mutation.error.message}
            </p>
          )}
          <button
            type="submit"
            className="btn-primary"
            disabled={mutation.isPending || name.trim() === user.name}
          >
            {mutation.isPending ? 'Saving…' : 'Save'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default ProfilePage;
