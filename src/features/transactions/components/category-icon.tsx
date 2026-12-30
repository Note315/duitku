import {
  Banknote,
  Car,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Laptop,
  MoreHorizontal,
  ReceiptText,
  ShoppingBag,
  Store,
  TrendingUp,
  Utensils,
} from 'lucide-react-native';

type CategoryIconProps = {
  category: string;
  size?: number;
  color: string;
  strokeWidth?: number;
};

export function CategoryIcon({
  category,
  size = 20,
  color,
  strokeWidth = 2,
}: CategoryIconProps) {
  const props = { size, color, strokeWidth };

  switch (category.trim().toLowerCase()) {
    case 'food':
      return <Utensils {...props} />;
    case 'transport':
    case 'transit':
      return <Car {...props} />;
    case 'bills':
      return <ReceiptText {...props} />;
    case 'shopping':
    case 'shop':
      return <ShoppingBag {...props} />;
    case 'entertainment':
      return <Film {...props} />;
    case 'health':
      return <HeartPulse {...props} />;
    case 'education':
      return <GraduationCap {...props} />;
    case 'salary':
      return <Banknote {...props} />;
    case 'freelance':
      return <Laptop {...props} />;
    case 'business':
      return <Store {...props} />;
    case 'investment':
    case 'invest':
      return <TrendingUp {...props} />;
    case 'gift':
      return <Gift {...props} />;
    case 'other':
      return <MoreHorizontal {...props} />;
    default:
      return <ReceiptText {...props} />;
  }
}
