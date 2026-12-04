import logo from '../assets/logo.png';
import CartButton from './CartButton';
import './Header.scss';

type HeaderProps = {
  subtitle: string;
};

function Header({ subtitle }: HeaderProps) {
  return (
    <header className="header">
      <div className="container header__inner">
        <div className="header__logo">
          <img src={logo} width={38} alt="React Pizza" />
          <div>
            <h1>React Pizza</h1>
            <p>{subtitle}</p>
          </div>
        </div>

        <CartButton />
      </div>
    </header>
  );
}

export default Header;
