export default function StatBox({ label, value }) {
  return (
    <div className="stat">
      {label}: {value}
    </div>
  );
}
