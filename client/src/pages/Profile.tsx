import { useAuth } from "@/_core/hooks/useAuth";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/contexts/ThemeContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

import { User, Globe, Accessibility, Moon, Sun, Type, Eye } from "lucide-react";

export default function Profile() {
  const { user, isAuthenticated } = useAuth();
  const { t, language, setLanguage } = useI18n();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="container py-8 max-w-2xl animate-fade-in">
      <h1 className="text-3xl font-bold mb-8">{t("profile.title")}</h1>

      {/* User Info */}
      <Card className="border-border/50 mb-6">
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <User className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">{user?.name || "User"}</h2>
              <p className="text-sm text-muted-foreground">{user?.email || ""}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {language === "th" ? "สมาชิกตั้งแต่" : "Member since"}{" "}
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString(language === "th" ? "th-TH" : "en-US") : ""}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Language Settings */}
      <Card className="border-border/50 mb-6">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Globe className="w-4 h-4" />
            {t("profile.language")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3">
            <Button
              variant={language === "th" ? "default" : "outline"}
              size="sm"
              onClick={() => setLanguage("th")}
            >
              ไทย
            </Button>
            <Button
              variant={language === "en" ? "default" : "outline"}
              size="sm"
              onClick={() => setLanguage("en")}
            >
              English
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card className="border-border/50 mb-6">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            {theme === "dark" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            {t("profile.darkMode")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <Label htmlFor="dark-mode" className="text-sm">
              {language === "th" ? "เปิดใช้โหมดมืด" : "Enable dark mode"}
            </Label>
            <Switch
              id="dark-mode"
              checked={theme === "dark"}
              onCheckedChange={toggleTheme}
            />
          </div>
        </CardContent>
      </Card>

      {/* Accessibility */}
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Accessibility className="w-4 h-4" />
            {t("profile.accessibility")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-muted-foreground" />
              <Label htmlFor="high-contrast" className="text-sm">{t("profile.highContrast")}</Label>
            </div>
            <Switch
              id="high-contrast"
              onCheckedChange={(checked) => {
                document.documentElement.classList.toggle("high-contrast", checked);
              }}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Type className="w-4 h-4 text-muted-foreground" />
              <Label htmlFor="large-text" className="text-sm">{t("profile.largeText")}</Label>
            </div>
            <Switch
              id="large-text"
              onCheckedChange={(checked) => {
                document.documentElement.classList.toggle("large-text", checked);
              }}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
