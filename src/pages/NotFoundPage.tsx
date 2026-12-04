import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <div className="content py-20 text-center">
      <p className="mb-2 text-6xl font-extrabold text-orange">404</p>
      <h2 className="mb-4 text-2xl font-extrabold">Page not found</h2>
      <p className="mb-8 text-gray-text">The page you are looking for does not exist.</p>
      <Link to="/" className="btn-dark">
        Back to the menu
      </Link>
    </div>
  );
}

export default NotFoundPage;
