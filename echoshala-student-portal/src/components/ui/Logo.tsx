import logo from '../../assets/echoshala-logo.jpeg'

// The original 1600 x 639 file, unchanged. Its wide white margin is hidden by the frame.
export function Logo({ width }: { width: number }) {
  const scale = width / 1360
  // The logo keeps its own white background, so dark mode shows it on a white plate.
  return (
    <span className="block w-fit shrink-0 rounded-lg bg-white in-data-[theme=dark]:p-2">
    <span className="block overflow-hidden" style={{ width, height: 290 * scale }}>
      <img src={logo} alt="EchoShala" className="max-w-none" style={{ width: 1600 * scale, marginLeft: -125 * scale, marginTop: -165 * scale }} />
    </span>
    </span>
  )
}
