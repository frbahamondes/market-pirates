// Lluvia de monedas de oro (solo CSS, sin dependencias).
export default function CoinRain({ count = 36 }) {
  const coins = Array.from({ length: count }, (_, i) => ({
    left: Math.random() * 100,
    delay: Math.random() * 0.9,
    dur: 1.4 + Math.random() * 1.2,
    size: 18 + Math.random() * 18,
    spin: Math.random() > 0.5 ? 1 : -1,
    key: i,
  }))
  return (
    <div className="coin-rain" aria-hidden="true">
      {coins.map((c) => (
        <span
          key={c.key}
          className="coin"
          style={{ left: `${c.left}%`, width: c.size, height: c.size, animationDelay: `${c.delay}s`, animationDuration: `${c.dur}s`, '--spin': c.spin }}
        />
      ))}
    </div>
  )
}
