import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import AppShell from "./components/layout/AppShell.jsx";
import { PublicOnly, RequireAuth, RequirePerm } from "./components/Guards.jsx";
import { Spinner } from "./components/ui/Feedback.jsx";

const page = (loader) => lazy(loader);


const Login = page(() => import("./pages/auth/Login.jsx"));
const RegisterCompany = page(() => import("./pages/auth/RegisterCompany.jsx"));
const ActivateOwner = page(() => import("./pages/auth/ActivateOwner.jsx"));

const Dashboard = page(() => import("./pages/dashboard/Dashboard.jsx"));
const AvailabilityBoard = page(() => import("./pages/availability/AvailabilityBoard.jsx"));
const Bookings = page(() => import("./pages/bookings/Bookings.jsx"));
const NewBooking = page(() => import("./pages/bookings/NewBooking.jsx"));
const BookingDetail = page(() => import("./pages/bookings/BookingDetail.jsx"));
const ActiveRentals = page(() => import("./pages/rentals/ActiveRentals.jsx"));
const ContractDetail = page(() => import("./pages/rentals/ContractDetail.jsx"));
const Handover = page(() => import("./pages/rentals/Handover.jsx"));
const Return = page(() => import("./pages/rentals/Return.jsx"));
const Trips = page(() => import("./pages/trips/Trips.jsx"));
const NewTrip = page(() => import("./pages/trips/NewTrip.jsx"));
const TripDetail = page(() => import("./pages/trips/TripDetail.jsx"));
const Fleet = page(() => import("./pages/fleet/Fleet.jsx"));
const VehicleForm = page(() => import("./pages/fleet/VehicleForm.jsx"));
const VehicleDetail = page(() => import("./pages/fleet/VehicleDetail.jsx"));
const Categories = page(() => import("./pages/fleet/Categories.jsx"));
const Customers = page(() => import("./pages/customers/Customers.jsx"));
const CustomerForm = page(() => import("./pages/customers/CustomerForm.jsx"));
const CustomerDetail = page(() => import("./pages/customers/CustomerDetail.jsx"));
const Drivers = page(() => import("./pages/drivers/Drivers.jsx"));
const Maintenance = page(() => import("./pages/maintenance/Maintenance.jsx"));
const Damage = page(() => import("./pages/damage/Damage.jsx"));
const Rates = page(() => import("./pages/rates/Rates.jsx"));
const Invoices = page(() => import("./pages/finance/Invoices.jsx"));
const InvoiceDetail = page(() => import("./pages/finance/InvoiceDetail.jsx"));
const NewInvoice = page(() => import("./pages/finance/NewInvoice.jsx"));
const Payments = page(() => import("./pages/finance/Payments.jsx"));
const Deposits = page(() => import("./pages/finance/Deposits.jsx"));
const Approvals = page(() => import("./pages/approvals/Approvals.jsx"));
const Reports = page(() => import("./pages/reports/Reports.jsx"));
const AskFleet = page(() => import("./pages/ai/AskFleet.jsx"));
const Settings = page(() => import("./pages/settings/Settings.jsx"));
const Companies = page(() => import("./pages/platform/Companies.jsx"));
const Account = page(() => import("./pages/account/Account.jsx"));
const NotFound = page(() => import("./pages/NotFound.jsx"));

const guard = (perms, element) => <RequirePerm perms={perms}>{element}</RequirePerm>;

export default function App() {
    return (
        <BrowserRouter>
            <Suspense fallback={<Spinner className="min-h-[50vh]" />}>
                <Routes>
                    <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
                    <Route path="/register-company" element={<PublicOnly><RegisterCompany /></PublicOnly>} />
                    <Route path="/activate" element={<PublicOnly><ActivateOwner /></PublicOnly>} />

                    <Route element={<RequireAuth><AppShell /></RequireAuth>}>
                        <Route index element={<Dashboard />} />
                        <Route path="availability" element={guard(["vehicle.view"], <AvailabilityBoard />)} />

                        <Route path="bookings" element={guard(["booking.view"], <Bookings />)} />
                        <Route path="bookings/new" element={guard(["booking.create"], <NewBooking />)} />
                        <Route path="bookings/:id" element={guard(["booking.view"], <BookingDetail />)} />

                        <Route path="rentals" element={guard(["contract.view"], <ActiveRentals />)} />
                        <Route path="rentals/returns" element={guard(["contract.view"], <ActiveRentals returnsOnly />)} />
                        <Route path="rentals/:id" element={guard(["contract.view"], <ContractDetail />)} />
                        <Route path="rentals/:id/handover" element={guard(["contract.update"], <Handover />)} />
                        <Route path="rentals/:id/return" element={guard(["contract.update"], <Return />)} />

                        <Route path="trips" element={guard(["trip.view"], <Trips />)} />
                        <Route path="trips/new" element={guard(["trip.create"], <NewTrip />)} />
                        <Route path="trips/:id" element={guard(["trip.view"], <TripDetail />)} />

                        <Route path="fleet" element={guard(["vehicle.view"], <Fleet />)} />
                        <Route path="fleet/new" element={guard(["vehicle.create"], <VehicleForm />)} />
                        <Route path="fleet/categories" element={guard(["vehicle.create", "vehicle.update", "rate.manage"], <Categories />)} />
                        <Route path="fleet/:id" element={guard(["vehicle.view"], <VehicleDetail />)} />
                        <Route path="fleet/:id/edit" element={guard(["vehicle.update"], <VehicleForm />)} />

                        <Route path="customers" element={guard(["customer.view"], <Customers />)} />
                        <Route path="customers/new" element={guard(["customer.create"], <CustomerForm />)} />
                        <Route path="customers/:id" element={guard(["customer.view"], <CustomerDetail />)} />
                        <Route path="customers/:id/edit" element={guard(["customer.update"], <CustomerForm />)} />

                        <Route path="drivers" element={guard(["driver.view"], <Drivers />)} />
                        <Route path="maintenance" element={guard(["maintenance.view"], <Maintenance />)} />
                        <Route path="damage" element={guard(["damage.view"], <Damage />)} />
                        <Route path="rates" element={guard(["rate.manage"], <Rates />)} />

                        <Route path="finance/invoices" element={guard(["invoice.view"], <Invoices />)} />
                        <Route path="finance/invoices/new" element={guard(["invoice.create"], <NewInvoice />)} />
                        <Route path="finance/invoices/:id" element={guard(["invoice.view"], <InvoiceDetail />)} />
                        <Route path="finance/payments" element={guard(["payment.view"], <Payments />)} />
                        <Route path="finance/deposits" element={guard(["deposit.view"], <Deposits />)} />

                        <Route path="approvals" element={guard(["approval.view"], <Approvals />)} />
                        <Route path="reports" element={guard(["report.view"], <Reports />)} />
                        <Route path="ask" element={guard(["report.view"], <AskFleet />)} />
                        <Route
                            path="settings"
                            element={guard(["tenant.manage", "tenant.view", "branch.view", "branch.create", "user.view", "role.manage"], <Settings />)}
                        />
                        <Route path="platform/companies" element={guard(["platform.manage"], <Companies />)} />
                        <Route path="account" element={<Account />} />
                        <Route path="*" element={<NotFound />} />
                    </Route>
                </Routes>
            </Suspense>
        </BrowserRouter>
    );
}
