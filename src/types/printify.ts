
export interface PrintifyProduct {
  id: string;
  title: string;
  description: string;
  image?: string;
  variants: PrintifyVariant[];
  colors?: PrintifyColor[];
}

export interface PrintifyVariant {
  id: string;
  title: string;
  price: string;
  image?: string;
  color?: string;
  size?: string;
}

export interface PrintifyColor {
  id: string;
  name: string;
  hex: string;
}
