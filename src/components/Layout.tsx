import { ReactNode, useEffect, useState } from "react"
import { useLocation } from "react-router-dom"
import Navbar from "./Navbar"
import Sidebar from "./Sidebar"
import Footer from "./Footer"
import AIAssistantDrawer from "./AIAssistantDrawer"

interface LayoutProps {
  children: ReactNode
  noFooter?: boolean
  noSidebar?: boolean
}

const SIDEBAR_STORAGE_KEY = "skiltrix_sidebar_collapsed"

export default function Layout({ children, noFooter, noSidebar }: LayoutProps) {
  const { pathname } = useLocation()
  const isCourseLearningRoute = /^\/courses\/[^/]+/.test(pathname)
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false)
  const [courseSidebarCollapsed, setCourseSidebarCollapsed] = useState<boolean>(true)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)

  useEffect(() => {
    if (isCourseLearningRoute) {
      setCourseSidebarCollapsed(true)
    }
  }, [isCourseLearningRoute, pathname])

  const effectiveCollapsed = isCourseLearningRoute ? courseSidebarCollapsed : sidebarCollapsed

  const handleToggleSidebar = () => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileSidebarOpen((prev) => !prev)
    } else if (isCourseLearningRoute) {
      setCourseSidebarCollapsed((prev) => !prev)
    } else {
      setSidebarCollapsed((prev) => !prev)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#0f0f0f] text-[#202124] dark:text-slate-100 transition-colors duration-200">
      <Navbar
        onToggleSidebar={noSidebar ? undefined : handleToggleSidebar}
        onOpenAi={() => setAiOpen(true)}
      />
      <AIAssistantDrawer open={aiOpen} onClose={() => setAiOpen(false)} />
      {!noSidebar && (
        <Sidebar
          collapsed={effectiveCollapsed}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />
      )}
      <div
        className={`flex-1 flex flex-col pt-16 transition-[padding] duration-200 ${
          noSidebar ? "" : effectiveCollapsed ? "lg:pl-[76px]" : "lg:pl-60"
        }`}
      >
        <main className="flex-1 min-w-0">{children}</main>
        {!noFooter && <Footer />}
      </div>
    </div>
  )
}
