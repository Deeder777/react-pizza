import { Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Home from './pages/Home';
import CartPage from './pages/CartPage';
import './App.scss';
import './pages/CartPage.scss';

function App() {
  return (
    <div className="wrapper">
      <Header subtitle="самая вкусная пицца во вселенной" />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/cart" element={<CartPage />} />
      </Routes>
    </div>
  );
}

export default App;
