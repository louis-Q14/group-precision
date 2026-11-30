/**
 * Icônes utilisables pour les prestations et leurs avantages.
 *
 * La base enregistre le NOM de l'icône (ex. « Lightbulb ») ; ce dictionnaire fait le lien
 * avec le composant lucide-react. Le back-office propose ces noms dans son sélecteur.
 */
import {
  Lightbulb, TrendingUp, Target, Zap, Shield, Clock, Users, BarChart3, Globe, Megaphone,
  Monitor, Network, MessageSquare, Search, HeadphonesIcon, Coins, Briefcase, Building2,
  Handshake, Settings, RefreshCw, ShoppingCart, Archive, GraduationCap, Package, CreditCard,
  BookOpen, Database, Link2, Printer, Wallet, Camera, Sparkles, Rocket, Award, Layers, Code,
  Smartphone, PenTool, Palette, Leaf, Truck, MapPin, Calendar, FileText, Lock, Heart, Star,
} from 'lucide-react';

export const ICONS = {
  Lightbulb, TrendingUp, Target, Zap, Shield, Clock, Users, BarChart3, Globe, Megaphone,
  Monitor, Network, MessageSquare, Search, Headphones: HeadphonesIcon, Coins, Briefcase, Building2,
  Handshake, Settings, RefreshCw, ShoppingCart, Archive, GraduationCap, Package, CreditCard,
  BookOpen, Database, Link2, Printer, Wallet, Camera, Sparkles, Rocket, Award, Layers, Code,
  Smartphone, PenTool, Palette, Leaf, Truck, MapPin, Calendar, FileText, Lock, Heart, Star,
};

export const ICON_NAMES = Object.keys(ICONS);

/** Icône de repli quand le nom enregistré est vide ou inconnu. */
export const DEFAULT_ICON = Sparkles;

export const iconFor = (name) => ICONS[name] ?? DEFAULT_ICON;

/** Nom d'un composant d'icône (sert au remplissage initial de la base). */
export function iconNameOf(component) {
  return Object.entries(ICONS).find(([, Icon]) => Icon === component)?.[0] ?? null;
}
