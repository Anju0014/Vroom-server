export interface Stats {
  totalCars: number;
  totalCustomers?: number;
  totalCarOwners?: number;
  totalBookings: number;
  activeRentals: number;

  // enable later
  // totalRevenue?: number;
  // activeRentals?: number;
  // monthlyRevenue?: { month: string; revenue: number }[];
}
