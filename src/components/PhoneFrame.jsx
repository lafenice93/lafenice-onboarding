export default function PhoneFrame({ children, themeDark = false }) {
  return (
    <div className={`phone ${themeDark ? 'theme-dark' : ''}`}>
      <div className="phone-screen">
        <div className="island" />
        {children}
      </div>
    </div>
  );
}
