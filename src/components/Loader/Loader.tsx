import "./Loader.css";

type LoaderProps = { label?: string };

export default function Loader({ label = "LOADING" }: LoaderProps) {
  return (
    <div className="site-loader" role="status" aria-live="polite">
      <span>{label}</span>
    </div>
  );
}
