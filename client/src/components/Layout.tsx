import { useAuth } from "@/_core/hooks/useAuth";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/contexts/ThemeContext";
import { getLoginUrl } from "@/const";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Home,
  Map,
  BarChart3,
  Users,
  Plus,
  Menu,
  X,
  Globe,
  Moon,
  Sun,
  Bell,
  User,
  LogOut,
  FileText,
  Shield,
  Navigation,
} from "lucide-react";
import { useState } from "react";
import { trpc } from "@/lib/trpc";

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const { user, isAuthenticated, logout } = useAuth();
  const { t, language, setLanguage } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { data: notifications } = trpc.notifications.list.useQuery(undefined, { enabled: isAuthenticated });
  const markReadMutation = trpc.notifications.markRead.useMutation();

  const unreadCount = notifications?.filter((item) => !item.isRead).length ?? 0;

  const navItems = [
    { href: "/", label: t("nav.home"), icon: Home },
    { href: "/map", label: t("nav.map"), icon: Map },
    { href: "/dashboard", label: t("nav.dashboard"), icon: BarChart3 },
    { href: "/community", label: t("nav.community"), icon: Users },
    { href: "/route-planner", label: t("nav.routePlanner"), icon: Navigation },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Skip to content link for keyboard users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-primary focus:text-primary-foreground focus:px-4 focus:py-2 focus:rounded-lg focus:shadow-lg"
      >
        {language === "th" ? "ข้ามไปเนื้อหาหลัก" : "Skip to main content"}
      </a>
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center transition-transform duration-150 group-hover:scale-105 group-active:scale-95">
              <span className="text-primary-foreground font-bold text-sm">W</span>
            </div>
            <span className="font-bold text-lg tracking-tight hidden sm:block">WalkWise</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {navItems.map((item) => {
              const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
              return (
                <Link key={item.href} href={item.href}>
                  <button
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                      isActive
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </button>
                </Link>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {isAuthenticated && (
              <Link href="/reports/create">
                <Button size="sm" className="hidden sm:flex gap-1.5 transition-transform active:scale-97">
                  <Plus className="w-4 h-4" />
                  {t("report.create")}
                </Button>
              </Link>
            )}

            {/* Language Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setLanguage(language === "th" ? "en" : "th")}
              aria-label="Toggle language"
              className="w-9 h-9"
            >
              <Globe className="w-4 h-4" />
            </Button>

            {/* Theme Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="w-9 h-9"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>

            {/* Notifications */}
            {isAuthenticated && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="w-9 h-9 relative" aria-label="Notifications">
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-4 h-4 rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground flex items-center justify-center">
                        {unreadCount}
                      </span>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80">
                  <div className="px-2 py-1.5 text-sm font-medium">
                    {language === "th" ? "การแจ้งเตือน" : "Notifications"}
                  </div>
                  <DropdownMenuSeparator />
                  {notifications && notifications.length > 0 ? notifications.slice(0, 5).map((item) => (
                    <DropdownMenuItem
                      key={item.id}
                      className="flex flex-col items-start gap-1 px-3 py-2"
                      onClick={() => {
                        if (!item.isRead) {
                          markReadMutation.mutate({ id: item.id });
                        }
                      }}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-sm font-medium">{language === "th" ? item.titleTh : item.titleEn}</span>
                        {!item.isRead && <span className="h-2 w-2 rounded-full bg-primary" />}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {language === "th" ? item.contentTh || "" : item.contentEn || ""}
                      </span>
                    </DropdownMenuItem>
                  )) : (
                    <div className="px-3 py-4 text-sm text-muted-foreground">
                      {language === "th" ? "ไม่มีการแจ้งเตือน" : "No notifications yet"}
                    </div>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* User Menu */}
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full" aria-label="User menu">
                    <User className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <div className="px-2 py-1.5">
                    <p className="text-sm font-medium">{user?.name || "User"}</p>
                    <p className="text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profile" className="flex items-center gap-2 cursor-pointer">
                      <User className="w-4 h-4" />
                      {t("nav.profile")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/my-reports" className="flex items-center gap-2 cursor-pointer">
                      <FileText className="w-4 h-4" />
                      {t("profile.myReports")}
                    </Link>
                  </DropdownMenuItem>
                  {user?.role === "admin" && (
                    <DropdownMenuItem asChild>
                      <Link href="/admin" className="flex items-center gap-2 cursor-pointer">
                        <Shield className="w-4 h-4" />
                        {t("nav.admin")}
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => logout()} className="flex items-center gap-2 cursor-pointer text-destructive">
                    <LogOut className="w-4 h-4" />
                    {t("nav.logout")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <a href={getLoginUrl()}>
                <Button size="sm" variant="outline" className="transition-transform active:scale-97">
                  {t("nav.login")}
                </Button>
              </a>
            )}

            {/* Mobile Menu Toggle */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden w-9 h-9"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-border bg-background animate-slide-up" aria-label="Mobile navigation">
            <div className="container py-3 space-y-1">
              {navItems.map((item) => {
                const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
                return (
                  <Link key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)}>
                    <button
                      className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      <item.icon className="w-4 h-4" />
                      {item.label}
                    </button>
                  </Link>
                );
              })}
              {isAuthenticated && (
                <Link href="/reports/create" onClick={() => setMobileMenuOpen(false)}>
                  <button className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-primary hover:bg-primary/10">
                    <Plus className="w-4 h-4" />
                    {t("report.create")}
                  </button>
                </Link>
              )}
            </div>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main id="main-content" className="flex-1" role="main">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-muted/30">
        <div className="container py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                  <span className="text-primary-foreground font-bold text-xs">W</span>
                </div>
                <span className="font-bold">WalkWise Bangkok</span>
              </div>
              <p className="text-sm text-muted-foreground">
                {language === "th"
                  ? "แพลตฟอร์มรายงานปัญหาเมืองอัจฉริยะ เพื่อกรุงเทพฯ ที่ดีกว่า"
                  : "Smart City Reporting Platform for a better Bangkok"}
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-3 text-sm">{language === "th" ? "ลิงก์" : "Links"}</h4>
              <div className="space-y-2">
                {navItems.map((item) => (
                  <Link key={item.href} href={item.href} className="block text-sm text-muted-foreground hover:text-foreground transition-colors">
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-3 text-sm">{language === "th" ? "การเข้าถึง" : "Accessibility"}</h4>
              <p className="text-sm text-muted-foreground">
                {language === "th"
                  ? "เว็บไซต์นี้ออกแบบตามมาตรฐาน WCAG เพื่อให้ทุกคนสามารถใช้งานได้"
                  : "This website is designed following WCAG standards for universal accessibility."}
              </p>
            </div>
          </div>
          <div className="mt-8 pt-4 border-t border-border text-center text-xs text-muted-foreground">
            © 2024 WalkWise Bangkok. {language === "th" ? "สงวนลิขสิทธิ์" : "All rights reserved."}
          </div>
        </div>
      </footer>
    </div>
  );
}
