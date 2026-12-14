import './Header.css';

export default function Header() {
  return (
    <header className="header">
      <img className="header__logo" src="/icon/32.png" alt="" width={20} height={20} />
      <span className="header__title">ScreenBoo</span>
    </header>
  );
}
