import { useState, type PointerEvent } from "react";
import { Home, CalendarDays, DollarSign, Music2, Menu, Video, Trophy, Settings, X, Users, HelpCircle, Play, AudioLines, Ticket } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetClose,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import ModuleArtwork from "@/components/ModuleArtwork";
import HelpCenter from "@/components/HelpCenter";
import ChromaticTuner from "@/components/ChromaticTuner";
import InstallAppDialog from "@/components/InstallAppDialog";
import { Smartphone } from "lucide-react";

const MobileNav = () => {
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [activeMenuItem, setActiveMenuItem] = useState<number | null>(null);
  const [showHelpCenter, setShowHelpCenter] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  const [showTuner, setShowTuner] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const isDashboard = location.pathname === "/" || location.pathname === "/dashboard";

  const mainNavItems = [
    { icon: Home, label: "Painel", path: "/" },
    { icon: CalendarDays, label: "Shows", path: "/agenda" },
    { icon: DollarSign, label: "Finanças", path: "/financas" },
  ];

  const moreNavItems = [
    { icon: Music2, label: "Repertório", path: "/repertorio" },
    { icon: Video, label: "Projeto Audiovisual", path: "/projeto" },
    { icon: Trophy, label: "Desafios", path: "/desafios" },
    { icon: Users, label: "Comunidades", path: "/comunidades" },
    { icon: Ticket, label: "Planos", path: "/planos" },
    { icon: Settings, label: "Configurações", path: "/configuracoes" },
  ];

  const isMoreActive = moreNavItems.some(item => location.pathname === item.path);

  const handleMoreItemClick = (path: string) => {
    navigate(path);
    setIsMoreOpen(false);
  };

  const menuItems = isDashboard ? [...mainNavItems.filter(item => item.path !== "/"), ...moreNavItems] : moreNavItems;
  const proximity = (index: number) => activeMenuItem === index ? "active" : activeMenuItem !== null && Math.abs(activeMenuItem - index) === 1 ? "near" : "rest";
  const trackMenuPosition = (container: HTMLDivElement, x: number, y: number) => {
    const bounds = container.getBoundingClientRect();
    if (x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom) {
      setActiveMenuItem(null);
      return;
    }
    let nearest: number | null = null;
    let distance = Infinity;
    container.querySelectorAll<HTMLElement>("[data-menu-index]").forEach(item => {
      const rect = item.getBoundingClientRect();
      const nextDistance = Math.abs(y - (rect.top + rect.height / 2));
      if (nextDistance < distance) {
        distance = nextDistance;
        nearest = Number(item.dataset.menuIndex);
      }
    });
    setActiveMenuItem(distance <= 42 ? nearest : null);
  };
  const trackMenuPointer = (event: PointerEvent<HTMLDivElement>) => trackMenuPosition(event.currentTarget, event.clientX, event.clientY);

  const handleHelpClick = () => {
    setIsMoreOpen(false);
    setShowHelpCenter(true);
  };

  return (
    <>
      {isDashboard ? <nav aria-label="Navegação do Painel" className="dashboard-dock">
        <Button variant="ghost" className="dashboard-dock-tab" onClick={() => setShowTuner(true)} aria-label="Abrir afinador" title="Abrir afinador"><AudioLines className="h-5 w-5" /><span>Afinador</span></Button>
        <Button className="dashboard-play" size="icon" aria-label="Abrir Panorama Visual" title="Abrir Panorama Visual" onClick={() => navigate('/panorama')}><Play className="h-7 w-7 fill-current" /></Button>
        <Button variant="ghost" className="dashboard-dock-tab" onClick={() => setIsMoreOpen(true)} aria-label="Abrir menu" title="Abrir menu"><Menu className="h-5 w-5" /><span>Menu</span></Button>
      </nav> : <nav aria-label="Navegação principal" className="mobile-floating-dock fixed md:hidden">
        <div className="grid grid-cols-4 items-center gap-1">
          {mainNavItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className="mobile-dock-item text-muted-foreground transition-colors"
              activeClassName="text-gold bg-gold/10"
            >
              <item.icon className="h-6 w-6" />
              <span className="text-[11px] font-medium">{item.label}</span>
            </NavLink>
          ))}
          
          {/* Botão Mais */}
          <Button variant="ghost"
            onClick={() => setIsMoreOpen(true)}
             className={`mobile-dock-item transition-colors ${
               isMoreActive ? "text-gold bg-gold/10" : "text-muted-foreground"
            }`}
          >
            <Menu className="h-6 w-6" />
            <span className="text-[10px] font-semibold tracking-wide">Mais</span>
          </Button>
        </div>
      </nav>}

      {/* Drawer do menu "Mais" */}
      <Sheet open={isMoreOpen} onOpenChange={open => { setIsMoreOpen(open); if (!open) setActiveMenuItem(null); }}>
        <SheetContent side="right" aria-describedby={undefined} className="mobile-menu-panel">
          <SheetHeader className="border-b border-gold/10 pb-4">
            <div className="flex items-center justify-between">
              <SheetTitle className="text-lg font-bold text-gold">Menu</SheetTitle>
              <SheetClose asChild>
                <Button variant="ghost" size="icon" aria-label="Fechar menu" className="text-muted-foreground hover:text-foreground transition-colors">
                  <X className="h-5 w-5" />
                </Button>
              </SheetClose>
            </div>
          </SheetHeader>
          
          <div className="module-menu mobile-menu-items" onPointerDown={trackMenuPointer} onPointerMove={trackMenuPointer} onPointerLeave={() => setActiveMenuItem(null)} onPointerCancel={() => setActiveMenuItem(null)} onTouchMove={event => { const touch = event.touches[0]; if (touch) trackMenuPosition(event.currentTarget, touch.clientX, touch.clientY); }} onTouchEnd={() => setActiveMenuItem(null)} onPointerUp={event => { if (event.pointerType !== "mouse") setActiveMenuItem(null); }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setActiveMenuItem(null); }}>
            {menuItems.map((item, index) => (
              <Button variant="ghost"
                key={item.path + item.label}
                data-menu-index={index}
                data-proximity={proximity(index)}
                data-neighbor={activeMenuItem !== null && index < activeMenuItem ? "above" : "below"}
                onFocus={() => setActiveMenuItem(index)}
                onClick={() => handleMoreItemClick(item.path)}
                aria-current={location.pathname === item.path ? 'page' : undefined}
                className="module-navigation mobile-menu-item"
              >
                <ModuleArtwork module={item.path} />
                <item.icon className="h-5 w-5" />
                <span className="font-medium">{item.label}</span>
              </Button>
            ))}
            
            {/* Help Button */}
            <Button variant="ghost" className="mobile-menu-item" data-menu-index={menuItems.length} data-proximity={proximity(menuItems.length)} onFocus={() => setActiveMenuItem(menuItems.length)} onClick={() => { setIsMoreOpen(false); setShowInstall(true); }}>
              <Smartphone className="h-5 w-5 text-gold" />
              <span className="font-medium">Instalar App</span>
            </Button>
            <Button variant="ghost"
              onClick={handleHelpClick}
              data-menu-index={menuItems.length + 1}
              data-proximity={proximity(menuItems.length + 1)}
              onFocus={() => setActiveMenuItem(menuItems.length + 1)}
              className="module-navigation mobile-menu-item"
            >
              <ModuleArtwork module="help" />
              <HelpCircle className="h-5 w-5" />
              <span className="font-medium">Central de Ajuda</span>
            </Button>
          </div>
          
          <div className="p-4 pt-2 border-t border-gold/10 mt-2">
            <p className="text-xs text-muted-foreground text-center">
              <span className="font-semibold text-gold">Play Pro</span> v1.0
            </p>
          </div>
        </SheetContent>
      </Sheet>
      
      {/* Help Center Modal */}
      <HelpCenter
        isOpen={showHelpCenter}
        onClose={() => setShowHelpCenter(false)}
      />
      <InstallAppDialog open={showInstall} onOpenChange={setShowInstall} />
      <ChromaticTuner open={showTuner} onOpenChange={setShowTuner} />
    </>
  );
};

export default MobileNav;
