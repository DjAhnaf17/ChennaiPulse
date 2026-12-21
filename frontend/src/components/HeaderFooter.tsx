import type {AppView} from '../types/pilot'
import {ArrowUpRight, BrandPulse} from './Icons'

export function Header({
  view,
  source,
  onNavigate,
}: {
  view: AppView
  source: string
  onNavigate: (hash: string) => void
}) {
  const navItems: {key: AppView; label: string; href: string}[] = [
    {key: 'home', label: 'Overview', href: '#home'},
    {key: 'forecast', label: 'Forecast', href: '#forecast'},
    {key: 'research', label: 'Research', href: '#research'},
  ]

  return (
    <header className="site-header">
      <a className="brand" href="#home" onClick={() => onNavigate('#home')}>
        <BrandPulse size={34} className="brand-icon" />
        <span className="brand-word">
          Chennai<em>Pulse</em>
        </span>
      </a>

      <nav className="pill-nav" aria-label="Primary navigation">
        {navItems.map(item => (
          <a
            key={item.key}
            href={item.href}
            aria-current={view === item.key ? 'page' : undefined}
            onClick={() => onNavigate(item.href)}
          >
            {item.label}
          </a>
        ))}
        <a
          href="#setup"
          className="nav-anchor"
          onClick={e => {
            if (view === 'home') {
              e.preventDefault()
              document.getElementById('setup')?.scrollIntoView({behavior: 'smooth'})
            } else {
              onNavigate('#setup')
            }
          }}
        >
          Prerequisites
        </a>
      </nav>

      <div className="status-pill" title="Active data source and synthetic-data disclaimer">
        <span className="status-dot" aria-hidden="true" />
        <small className="status">Synthetic pilot · {source}</small>
      </div>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div className="footer-brand">
          <div className="brand">
            <BrandPulse size={28} className="brand-icon" />
            <span className="brand-word">
              Chennai<em>Pulse</em>
            </span>
          </div>
          <p>
            Synthetic urban mobility research prototype exploring H3 spatial demand forecasting across
            Chennai with reproducible Python modeling and interactive 3D visualization.
          </p>
          <span className="disclaimer-chip">Synthetic data only · Not live Chennai dispatch</span>
        </div>

        <div>
          <h4>Explore</h4>
          <ul>
            <li><a href="#home">Landing overview</a></li>
            <li><a href="#pipeline">Architecture flow</a></li>
            <li><a href="#forecast">Forecast dashboard</a></li>
            <li><a href="#research">Model benchmarks</a></li>
          </ul>
        </div>

        <div>
          <h4>Prerequisites</h4>
          <ul>
            <li><a href="#data-sources">Data sources</a></li>
            <li><a href="#tech-stack">Technology stack</a></li>
            <li><a href="#setup">Quickstart setup</a></li>
            <li><a href="#roadmap">Roadmap</a></li>
          </ul>
        </div>

        <div>
          <h4>Repository</h4>
          <ul>
            <li>
              <a href="https://github.com/DjAhnaf17/ChennaiPulse" target="_blank" rel="noreferrer">
                GitHub repository <ArrowUpRight size={13} />
              </a>
            </li>
            <li>
              <a href="https://github.com/DjAhnaf17/ChennaiPulse/blob/main/ABSTRACT.md" target="_blank" rel="noreferrer">
                Research abstract <ArrowUpRight size={13} />
              </a>
            </li>
            <li>
              <a href="https://github.com/DjAhnaf17/ChennaiPulse/blob/main/docs/architecture.md" target="_blank" rel="noreferrer">
                Architecture spec <ArrowUpRight size={13} />
              </a>
            </li>
            <li>
              <a href="https://github.com/DjAhnaf17/ChennaiPulse/blob/main/docs/data.md" target="_blank" rel="noreferrer">
                Data contract <ArrowUpRight size={13} />
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <span>ChennaiPulse · Forecasting the City&apos;s Next Ride</span>
        <span>All timestamps in Asia/Kolkata (IST) · Seed 24 reproducible pilot</span>
      </div>
    </footer>
  )
}
