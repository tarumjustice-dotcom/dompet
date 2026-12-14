import React from 'react';
import {
  UtensilsCrossed,
  Car,
  ShoppingBag,
  Receipt,
  Gamepad2,
  HeartPulse,
  GraduationCap,
  Users,
  Sparkles,
  Wallet,
  Store,
  Laptop,
  TrendingUp,
  Gift,
  Coins,
  Banknote,
  Landmark,
  QrCode,
  Smartphone,
  CreditCard,
  CircleDollarSign,
  Home,
  Wrench,
  Coffee,
  Fuel,
  Package,
  Briefcase,
  Tag,
  Plane,
  Zap,
} from 'lucide-react';

interface CategoryIconProps {
  name: string;
  iconName?: string;
  className?: string;
  size?: number;
}

export const CATEGORY_ICON_OPTIONS: { id: string; label: string }[] = [
  { id: 'UtensilsCrossed', label: 'Makanan' },
  { id: 'Coffee', label: 'Minuman' },
  { id: 'Car', label: 'Transport' },
  { id: 'Fuel', label: 'BBM' },
  { id: 'ShoppingBag', label: 'Belanja' },
  { id: 'Receipt', label: 'Tagihan' },
  { id: 'Zap', label: 'Listrik/Air' },
  { id: 'Home', label: 'Rumah' },
  { id: 'Wrench', label: 'Perbaikan' },
  { id: 'HeartPulse', label: 'Kesehatan' },
  { id: 'GraduationCap', label: 'Edukasi' },
  { id: 'Gamepad2', label: 'Hiburan' },
  { id: 'Users', label: 'Keluarga' },
  { id: 'Plane', label: 'Perjalanan' },
  { id: 'Package', label: 'Logistik' },
  { id: 'Wallet', label: 'Gaji/Kas' },
  { id: 'Store', label: 'Bisnis' },
  { id: 'Laptop', label: 'Proyek' },
  { id: 'Briefcase', label: 'Kantor' },
  { id: 'TrendingUp', label: 'Investasi' },
  { id: 'Gift', label: 'Hadiah' },
  { id: 'Coins', label: 'Koin' },
  { id: 'Sparkles', label: 'Lainnya' },
  { id: 'Tag', label: 'Label' },
];

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  name,
  iconName,
  className = '',
  size = 18,
}) => {
  const key = iconName || name;

  switch (key) {
    case 'Makanan & Minuman':
    case 'UtensilsCrossed':
      return <UtensilsCrossed size={size} className={className} />;
    case 'Coffee':
      return <Coffee size={size} className={className} />;
    case 'Transportasi':
    case 'Car':
      return <Car size={size} className={className} />;
    case 'Fuel':
      return <Fuel size={size} className={className} />;
    case 'Belanja Harian':
    case 'ShoppingBag':
      return <ShoppingBag size={size} className={className} />;
    case 'Tagihan & Utilitas':
    case 'Receipt':
      return <Receipt size={size} className={className} />;
    case 'Zap':
      return <Zap size={size} className={className} />;
    case 'Home':
      return <Home size={size} className={className} />;
    case 'Wrench':
      return <Wrench size={size} className={className} />;
    case 'Hiburan & Santai':
    case 'Gamepad2':
      return <Gamepad2 size={size} className={className} />;
    case 'Kesehatan':
    case 'HeartPulse':
      return <HeartPulse size={size} className={className} />;
    case 'Pendidikan':
    case 'GraduationCap':
      return <GraduationCap size={size} className={className} />;
    case 'Keluarga':
    case 'Users':
      return <Users size={size} className={className} />;
    case 'Plane':
      return <Plane size={size} className={className} />;
    case 'Package':
      return <Package size={size} className={className} />;
    case 'Gaji & Upah':
    case 'Wallet':
      return <Wallet size={size} className={className} />;
    case 'Bisnis & Jualan':
    case 'Store':
      return <Store size={size} className={className} />;
    case 'Freelance & Proyek':
    case 'Laptop':
      return <Laptop size={size} className={className} />;
    case 'Briefcase':
      return <Briefcase size={size} className={className} />;
    case 'Investasi':
    case 'TrendingUp':
      return <TrendingUp size={size} className={className} />;
    case 'Hadiah & Bonus':
    case 'Gift':
      return <Gift size={size} className={className} />;
    case 'Tunai':
    case 'Banknote':
      return <Banknote size={size} className={className} />;
    case 'Transfer Bank':
    case 'Landmark':
      return <Landmark size={size} className={className} />;
    case 'QRIS':
    case 'QrCode':
      return <QrCode size={size} className={className} />;
    case 'E-Wallet':
    case 'Smartphone':
      return <Smartphone size={size} className={className} />;
    case 'Kartu Debit/Kredit':
    case 'CreditCard':
      return <CreditCard size={size} className={className} />;
    case 'Coins':
      return <Coins size={size} className={className} />;
    case 'Lainnya':
    case 'Sparkles':
      return <Sparkles size={size} className={className} />;
    case 'Tag':
      return <Tag size={size} className={className} />;
    default:
      return <CircleDollarSign size={size} className={className} />;
  }
};
