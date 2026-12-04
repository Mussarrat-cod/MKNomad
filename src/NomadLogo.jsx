/** Renders the NOMAD wordmark asset from /public/nomad-logo.svg. */
export default function NomadLogo({ className = "", ...props }) {
  return (
    <img
      src="/nomad-logo.svg"
      alt="Nomad"
      className={className}
      {...props}
    />
  );
}
