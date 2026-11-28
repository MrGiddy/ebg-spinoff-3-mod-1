import { ArrowRight, ChevronDown, ChevronRight, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import * as ReactRouterDOM from 'react-router-dom';
import { useLocation } from 'react-router-dom';
import { NAV_ITEMS, SERVICE_CATEGORIES } from '../constants';
import { useScrollSpy } from '../hooks/useScrollSpy';

const { Link } = ReactRouterDOM;

export default function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(() =>
    typeof window !== 'undefined' ? window.scrollY > 20 : false
  );
  const [isMounted, setIsMounted] = useState(false);
  const [mobileServicesExpanded, setMobileServicesExpanded] = useState(false);
  const location = useLocation();
  const isHomePage = location.pathname === '/';
  
  // Extract section IDs for the scroll spy (removing the '/#' prefix)
  const sectionIds = NAV_ITEMS.map(item => item.href.substring(2));
  const activeSection = useScrollSpy(isHomePage ? sectionIds : []);

  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      setIsMounted(true);
    });
    return () => cancelAnimationFrame(frameId);
  }, []);

  // Handle scroll effect for header styling
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    
    // Check initial scroll
    handleScroll();
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // Reset mobile expanded state when menu closes
  useEffect(() => {
    if (!isOpen) {
      setMobileServicesExpanded(false);
    }
  }, [isOpen]);

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  const closeMenu = () => {
    setIsOpen(false);
  };

  const getLinkClasses = (href: string) => {
    const sectionId = href.substring(2); // Remove '/#'
    const isActive = isHomePage && (activeSection === sectionId);
    
    return `font-medium relative py-1 transition-colors duration-300 ${
      isActive ? 'text-primaryDark font-semibold' : 'text-dark hover:text-primaryDark'
    } after:content-[''] after:absolute after:bottom-0 after:left-0 after:h-[2px] after:bg-secondary after:transition-all after:duration-300 ${
      isActive ? 'after:w-full' : 'after:w-0 hover:after:w-full'
    }`;
  };

  const isServicesActive = location.pathname.includes('/services') || (isHomePage && activeSection === 'services');

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      <div 
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden ${
            isMounted ? 'transition-[opacity,visibility] duration-300 ease-out' : ''
        } ${
            isOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
        }`}
        onClick={closeMenu}
        aria-hidden="true"
      />

      <header 
        className={`fixed top-0 left-0 w-full z-50 ${
            isMounted ? 'transition-[background-color,box-shadow,padding] duration-300' : ''
        } ${
            scrolled || !isHomePage ? 'py-3' : 'py-4'
        } ${
            scrolled || isOpen || !isHomePage
              ? 'bg-white shadow-md' 
              : 'bg-white/95 backdrop-blur-sm shadow-sm'
        }`}
      >
        <div className="container mx-auto px-3 sm:px-4 flex justify-between items-center gap-2 sm:gap-4 relative z-50">
          {/* Logo Section */}
          <Link to="/#home" className="flex items-center gap-1.5 sm:gap-4 group select-none min-w-0" onClick={closeMenu} aria-label="Earthbinders Homepage">
              {/* Logo Image */}
              <div className="relative w-7 h-7 min-[375px]:w-8 min-[375px]:h-8 sm:w-12 sm:h-12 flex-shrink-0 transition-transform duration-300 ease-out group-hover:scale-105">
                 <img 
                   src="https://via.placeholder.com/100x84/539BD4/ffffff?text=EBG" 
                   alt="Earthbinders Logo" 
                   className="w-full h-full object-contain drop-shadow-sm"
                 />
              </div>
              
              {/* Logo Text */}
              <div className="flex flex-col justify-center min-w-0">
                  <div className="font-heading text-xs min-[360px]:text-[13px] min-[390px]:text-sm sm:text-xl leading-none tracking-tight transition-colors duration-300 whitespace-nowrap">
                      <span className="font-bold text-primary">Earthbinders</span> 
                      <span className="font-light text-secondary ml-1">Geo-Engineering</span>
                  </div>
                  {/* Tagline with increased top margin for better spacing */}
                  <div className="text-[6px] min-[360px]:text-[6.5px] min-[390px]:text-[7px] sm:text-[0.6rem] uppercase font-semibold mt-1 sm:mt-1.5 w-full text-justify [text-align-last:justify] text-dark leading-tight tracking-tight sm:tracking-wider">
                      GEO-ENGINEERING AND GEOLOGICAL CONSULTING FIRM
                  </div>
              </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:block" aria-label="Desktop Navigation">
            <ul className="flex items-center space-x-8">
              {NAV_ITEMS.map((item) => {
                if (item.label === 'Services') {
                  return (
                    <li key={item.label} className="relative group h-full flex items-center" aria-haspopup="true">
                      <div className="flex items-center h-full">
                        <Link 
                          to={item.href}
                          className={`font-medium relative py-1 transition-colors duration-300 flex items-center gap-1.5 ${
                            isServicesActive ? 'text-primaryDark font-semibold' : 'text-dark hover:text-primaryDark'
                          }`}
                        >
                          {item.label}
                          <ChevronDown size={14} className="transition-transform duration-300 group-hover:rotate-180 opacity-70 mt-0.5" />
                          <span className={`absolute bottom-0 left-0 h-[2px] bg-secondary transition-all duration-300 ${isServicesActive ? 'w-full' : 'w-0 group-hover:w-full'}`}></span>
                        </Link>
                      </div>

                      {/* Hover bridge to prevent dropdown from closing when moving mouse */}
                      <div className="absolute top-full left-0 w-full h-4 bg-transparent"></div>

                      {/* Dropdown Menu - Main Level */}
                      <div className={`absolute top-[calc(100%+0.5rem)] -left-4 w-56 lg:w-60 opacity-0 invisible pointer-events-none group-hover:opacity-100 group-hover:visible group-hover:pointer-events-auto transform group-hover:translate-y-0 translate-y-2 z-50 ${
                        isMounted ? 'transition-[opacity,transform,visibility] duration-200' : ''
                      }`}>
                         {/* Container */}
                         <div className="bg-white rounded-xl shadow-xl border border-gray-100 py-2 relative">
                            {/* Arrow Tip */}
                            <div className="absolute -top-1.5 left-8 w-3 h-3 bg-white border-t border-l border-gray-100 transform rotate-45"></div>

                            {SERVICE_CATEGORIES.map((category) => (
                              <div key={category.id} className="relative group/item px-2">
                                 {/* Category Item */}
                                 <Link 
                                     to={`/services/${category.id}`}
                                     className="flex items-center justify-between px-3 py-2 rounded-lg text-textLight hover:text-dark hover:bg-gray-50 transition-colors group-hover/item:bg-gray-50 group-hover/item:text-dark"
                                 >
                                     <div className="flex items-center gap-2">
                                         <div className="w-7 h-7 rounded-full bg-gray-50 flex items-center justify-center text-primary group-hover/item:bg-white group-hover/item:shadow-sm transition-all shrink-0">
                                            {/* Standardized icon size */}
                                             <category.icon size={14} />
                                         </div>
                                         <span className="font-semibold text-xs leading-tight">{category.title}</span>
                                     </div>
                                     <ChevronRight size={14} className="text-gray-300 group-hover/item:text-primary transition-colors shrink-0" />
                                 </Link>
 
                                 {/* Submenu (Flyout) - Differentiated Style */}
                                 <div className={`absolute top-0 left-[95%] w-52 pl-2 opacity-0 invisible pointer-events-none group-hover/item:opacity-100 group-hover/item:visible group-hover/item:pointer-events-auto transform group-hover/item:translate-x-0 -translate-x-2 z-50 ${
                                   isMounted ? 'transition-[opacity,transform,visibility] duration-200' : ''
                                 }`}>
                                     <div className="bg-gray-50 rounded-xl shadow-2xl border border-gray-200 p-2 border-l-4 border-l-secondary">
                                         {/* Submenu Links - Simplified */}
                                         <div className="space-y-0.5">
                                             {category.offerings.map(offering => (
                                                 <Link 
                                                     key={offering.id}
                                                     to={`/services/${category.id}/${offering.id}`}
                                                     className="block px-3 py-1.5 rounded-lg text-xs text-textLight font-medium hover:text-primaryDark hover:bg-white hover:shadow-sm transition-all duration-200"
                                                 >
                                                     {offering.title}
                                                 </Link>
                                             ))}
                                         </div>
                                         
                                         {/* Submenu Footer */}
                                         <div className="mt-2 pt-2 border-t border-gray-200">
                                             <Link 
                                                 to={`/services/${category.id}`} 
                                                 className="flex items-center justify-between px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-primaryDark hover:text-dark transition-colors"
                                             >
                                                 <span>View All</span>
                                                 <ArrowRight size={12} />
                                             </Link>
                                         </div>
                                     </div>
                                 </div>
                              </div>
                            ))}
                         </div>
                      </div>
                    </li>
                  );
                }

                return (
                  <li key={item.label}>
                    <Link 
                      to={item.href} 
                      className={getLinkClasses(item.href)}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link 
                  to="/contact" 
                  className="group px-6 py-2.5 rounded-full font-bold text-sm uppercase tracking-wide transition-all duration-300 shadow-md hover:shadow-xl transform hover:-translate-y-0.5 active:translate-y-0 flex items-center gap-2 bg-primaryDark text-white hover:bg-secondary hover:text-dark"
                >
                  <span>Contact Us</span>
                  <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </li>
            </ul>
          </nav>

          {/* Mobile Menu Button */}
          <button 
            type="button"
            className="lg:hidden shrink-0 text-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-primary p-2 rounded-md hover:bg-gray-100 transition-colors"
            onClick={toggleMenu}
            aria-expanded={isOpen}
            aria-label={isOpen ? "Close menu" : "Open menu"}
          >
            {isOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>

        {/* Mobile Navigation Dropdown */}
        <div 
          className={`lg:hidden absolute top-full left-0 w-full grid ${
            isMounted ? 'transition-[grid-template-rows,opacity,visibility] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]' : ''
          } ${
            isOpen ? 'grid-rows-[1fr] opacity-100 visible' : 'grid-rows-[0fr] opacity-0 invisible pointer-events-none'
          }`}
        >
          <div className="min-h-0 overflow-hidden bg-dark text-white shadow-2xl border-t border-white/10">
            <div className="h-px w-full bg-gradient-to-r from-transparent via-primary/50 to-transparent" aria-hidden="true" />
            <nav
              className={`container mx-auto px-4 py-2.5 max-h-[80vh] overflow-y-auto ${
                isMounted ? 'transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]' : ''
              } ${
                isOpen ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
              }`}
              aria-label="Mobile Navigation"
            >
              <ul className="flex flex-col divide-y divide-white/10">
                {NAV_ITEMS.map((item) => {
                   // Handle Services Dropdown for Mobile
                   if (item.label === 'Services') {
                     return (
                       <li key={item.label} className="py-0.5">
                         <button
                           type="button"
                           onClick={() => setMobileServicesExpanded(!mobileServicesExpanded)}
                           className={`w-full min-h-[44px] flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
                             isServicesActive || mobileServicesExpanded
                               ? 'text-secondary font-semibold bg-white/[0.04]'
                               : 'text-gray-100 hover:bg-white/5 hover:text-white'
                           }`}
                           aria-expanded={mobileServicesExpanded}
                         >
                           <span>{item.label}</span>
                           <ChevronDown size={16} className={`transition-transform duration-200 ${mobileServicesExpanded ? 'rotate-180 text-secondary' : 'text-gray-400'}`} />
                         </button>

                         {/* Mobile Submenu */}
                         <div
                           className={`grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                             mobileServicesExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                           }`}
                         >
                           <div className="min-h-0 overflow-hidden">
                             <div className="pt-1 pb-2">
                               <div className="bg-black/25 rounded-lg border border-white/5 divide-y divide-white/5">
                                 <Link 
                                   to="/#services"
                                   className="flex items-center justify-between min-h-[42px] px-3.5 py-2 text-[13px] font-semibold text-secondary hover:bg-white/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                                   onClick={closeMenu}
                                 >
                                   <span>All Services</span>
                                   <ArrowRight size={13} className="text-secondary/80 shrink-0" />
                                 </Link>
                                 {SERVICE_CATEGORIES.map(category => (
                                   <Link 
                                     key={category.id}
                                     to={`/services/${category.id}`}
                                     className="flex items-center gap-2.5 min-h-[42px] px-3.5 py-2 text-[13px] text-gray-300 hover:text-white hover:bg-white/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                                     onClick={closeMenu}
                                   >
                                     <category.icon size={15} className="text-primary shrink-0" />
                                     <span className="truncate">{category.title}</span>
                                   </Link>
                                 ))}
                               </div>
                             </div>
                           </div>
                         </div>
                       </li>
                     );
                   }

                   const sectionId = item.href.substring(2);
                   const isActive = isHomePage && (activeSection === sectionId);
                   return (
                    <li key={item.label} className="py-0.5">
                      <Link 
                        to={item.href} 
                        className={`min-h-[44px] flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
                          isActive 
                            ? 'text-secondary font-semibold bg-white/[0.04]' 
                            : 'text-gray-100 hover:bg-white/5 hover:text-white'
                        }`}
                        onClick={closeMenu}
                      >
                        <span>{item.label}</span>
                        {isActive && <ChevronRight size={15} className="text-secondary shrink-0" />}
                      </Link>
                    </li>
                  );
                })}
                <li className="pt-3 pb-1.5">
                  <Link 
                    to="/contact" 
                    className="group flex items-center justify-center gap-2 w-full text-center bg-secondary text-dark px-5 py-3 rounded-xl font-bold text-sm uppercase tracking-wider hover:bg-white hover:text-dark transition-colors duration-200 shadow-lg active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    onClick={closeMenu}
                  >
                    <span>Contact Us</span>
                    <ArrowRight size={17} className="transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </header>
    </>
  );
}