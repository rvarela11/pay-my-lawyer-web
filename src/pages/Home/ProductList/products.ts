type Product = {
  description: string;
  name: string;
};

export const PRODUCTS: Product[] = [
  {
    description: 'Create an invoice, send it and see when it’s paid.',
    name: 'Billing and invoicing',
  },
  {
    description:
      'Take cards and bank transfers online, and record cash and checks.',
    name: 'Payments',
  },
  {
    description: 'Look up any client’s details, invoices and payments.',
    name: 'Client records',
  },
  {
    description:
      'Schedule meetings and court dates, and charge for consultations.',
    name: 'Appointment calendar',
  },
];
