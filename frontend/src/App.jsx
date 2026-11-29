import { useState, useEffect } from 'react'
import { Package, Search, AlertTriangle, Shield, RotateCcw, Sun, Moon } from 'lucide-react'
import SellerUpload from './components/SellerUpload'
import BuyerView from './components/BuyerView'
import DisputeCenter from './components/DisputeCenter'
import './App.css'

const TABS = [
  { id: 'seller', label: 'Seller Upload', icon: Package },
  { id: 'buyer', label: 'Buyer View', icon: Search },
  { id: 'dispute', label: 'Dispute Center', icon: AlertTriangle },
]

const PAGE_CONFIG = {
  seller: {
    title: 'Seller Upload',
    subtitle: 'Create verified listings with AI-powered condition analysis',
    icon: Package,
  },
  buyer: {
    title: 'Buyer View',
    subtitle: 'Browse verified products with transparent condition reports',
    icon: Search,
  },
  dispute: {
    title: 'Dispute Center',
    subtitle: 'File evidence-based disputes with AI damage verification',
    icon: AlertTriangle,
  },
}

function TabButton({ tab, isActive, onClick }) {
  const Icon = tab.icon
  return (
    <button
      onClick={() => onClick(tab.id)}
      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
        isActive
          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25'
          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
      }`}
    >
      <Icon className="w-4 h-4" />
      {tab.label}
    </button>
  )
}

function App() {
  const [activeTab, setActiveTab] = useState('seller')
  const [darkMode, setDarkMode] = useState(false)
  const [selectedListingId, setSelectedListingId] = useState(null)

  useEffect(() => {
    const handleSwitchTab = (e) => {
      if (e.detail && PAGE_CONFIG[e.detail]) {
        setActiveTab(e.detail)
      }
    }
    window.addEventListener('switch-tab', handleSwitchTab)
    return () => window.removeEventListener('switch-tab', handleSwitchTab)
  }, [])

  const handleAnalysisComplete = (listingId) => {
    if (listingId) setSelectedListingId(listingId)
    setActiveTab('buyer')
  }

  const CurrentIcon = PAGE_CONFIG[activeTab].icon

  return (
    <div className={`min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300 ${darkMode ? 'dark' : ''}`}>
      {/* Sticky Glass Header */}
      <nav className="sticky top-0 z-50 glass border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-18">
            {/* Logo & Brand */}
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
                  <Shield className="w-6 h-6 text-white" />
                </div>
                <span className="absolute -bottom-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white dark:border-slate-950" />
              </div>
              <span className="text-xl lg:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">TrustLens AI</span>
            </div>

            {/* Center: Segmented Tab Switcher */}
            <div className="hidden lg:flex bg-slate-100 dark:bg-slate-800/50 rounded-xl p-1" role="tablist" aria-label="Main navigation">
              {TABS.map((tab) => (
                <TabButton
                  key={tab.id}
                  tab={tab}
                  isActive={activeTab === tab.id}
                  onClick={setActiveTab}
                />
              ))}
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2">
              {/* Mobile tab selector */}
              <select
                value={activeTab}
                onChange={(e) => setActiveTab(e.target.value)}
                className="lg:hidden px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent cursor-pointer appearance-none"
                aria-label="Select page"
              >
                {TABS.map((tab) => (
                  <option key={tab.id} value={tab.id}>{tab.label}</option>
                ))}
              </select>

              {/* Dark mode toggle */}
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-200"
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {darkMode ? (
                  <Sun className="w-5 h-5" />
                ) : (
                  <Moon className="w-5 h-5" />
                )}
              </button>

              {/* Reset Demo button */}
              <button
                onClick={() => {
                  if (window.confirm('Reset demo data? This will clear all listings and uploads.')) {
                    fetch('http://localhost:8000/api/admin/reset', { method: 'POST' })
                      .then(() => window.location.reload())
                      .catch(() => alert('Failed to reset demo'))
                  }
                }}
                className="hidden sm:flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all duration-200"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Demo
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Page Header Banner */}
      <header className="bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm border-b border-slate-200/50 dark:border-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          <div className="flex items-center gap-4 animate-fade-in">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <CurrentIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                {PAGE_CONFIG[activeTab].title}
              </h1>
              <p className="text-slate-600 dark:text-slate-400 mt-1 text-lg">
                {PAGE_CONFIG[activeTab].subtitle}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'seller' && <SellerUpload onAnalysisComplete={handleAnalysisComplete} />}
        {activeTab === 'buyer' && <BuyerView initialListingId={selectedListingId} />}
        {activeTab === 'dispute' && <DisputeCenter />}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/50 dark:border-slate-800/50 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm text-slate-500 dark:text-slate-400">
          TrustLens AI &mdash; Building trust in peer-to-peer commerce through AI verification
        </div>
      </footer>
    </div>
  )
}

export default App