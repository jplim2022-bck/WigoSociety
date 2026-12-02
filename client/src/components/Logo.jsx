export default function Logo({ className = '' }) {
  return (
    <div className={`flex items-center select-none ${className}`}>
      <div className="h-9 w-36 overflow-hidden rounded-md flex items-center justify-center">
        <img
          src="/wigo-society-logo.jpg"
          alt="WIGO SOCIETY"
          className="h-28 w-36 max-w-none object-cover object-center mix-blend-lighten"
        />
      </div>
    </div>
  );
}
