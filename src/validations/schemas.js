import { z } from "zod";


const blankToUndef = (v) => (v === "" || v === null || (typeof v === "number" && Number.isNaN(v)) ? undefined : v);

const req = (msg = "Required") => z.string().trim().min(1, msg);
const opt = z.preprocess(blankToUndef, z.string().trim().optional());
const optTin = z.preprocess(
    blankToUndef,
    z.string().trim().regex(/^\d{9}$/, "TIN number must be a 9-digit number").optional()
);
const optEmail = z.preprocess(blankToUndef, z.email("Enter a valid email address").optional());
const phone = z
    .string()
    .trim()
    .min(9, "Enter a phone number")
    .regex(/^\+?[0-9\s-]{9,16}$/, "Use digits only, e.g. 0788 123 456");
const money = (msg = "Enter an amount") =>
    z.preprocess(blankToUndef, z.coerce.number({ message: msg }).min(0, "Cannot be negative"));
const optMoney = z.preprocess(blankToUndef, z.coerce.number().min(0, "Cannot be negative").optional());
const int = (msg = "Enter a whole number") =>
    z.preprocess(blankToUndef, z.coerce.number({ message: msg }).int(msg).min(0, "Cannot be negative"));
const optInt = z.preprocess(blankToUndef, z.coerce.number().int().min(0).optional());
const optId = z.preprocess(blankToUndef, z.string().optional());
const date = (msg = "Pick a date") => z.string().min(1, msg);
const optDate = z.preprocess(blankToUndef, z.string().optional());


export function compact(obj) {
    return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== "" && v !== undefined));
}


export const loginSchema = z.object({
    identifier: req("Enter your email or phone number"),
    password: req("Enter your password"),
});

export const companySchema = z.object({
    company_name: req("Enter the company name"),
    contact_name: req("Enter the contact person"),
    contact_phone: phone,
    contact_email: z.string().trim().min(1, "Enter an email address. The invitation code is sent there.").pipe(z.email("Enter a valid email address")),
    tin_number: optTin,
    country: req(),
    currency: req(),
});

const password = z.string().min(8, "Use at least 8 characters");

export const ownerSchema = z
    .object({
        invitation_token: req("Paste the invitation code from Twende"),
        name: req("Enter your full name"),
        phone,
        email: optEmail,
        password,
        confirm: z.string(),
    })
    .refine((d) => d.password === d.confirm, { message: "Passwords do not match", path: ["confirm"] });

export const changePasswordSchema = z
    .object({ current_password: req("Enter your current password"), new_password: password, confirm: z.string() })
    .refine((d) => d.new_password === d.confirm, { message: "Passwords do not match", path: ["confirm"] });


export const tenantSchema = z.object({
    name: req("Enter the company name"),
    contact_email: optEmail,
    contact_phone: opt,
    tin_number: optTin,
    country: req(),
    currency: req(),
    vat_rate: z.preprocess(blankToUndef, z.coerce.number().min(0).max(100).optional()),
    vat_inclusive: z.boolean().optional(),
});

export const branchSchema = z.object({
    name: req("Enter the branch name"),
    address: req("Enter the address"),
    latitude: z.preprocess(blankToUndef, z.coerce.number().min(-90).max(90).optional()),
    longitude: z.preprocess(blankToUndef, z.coerce.number().min(-180).max(180).optional()),
    opening_hours: opt,
});

export const userSchema = z.object({
    name: req("Enter the full name"),
    phone,
    email: optEmail,
    password,
    branch_id: optId,
    role_ids: z.array(z.string()).min(1, "Choose at least one role"),
    branch_ids: z.array(z.string()).default([]),
});


export const categorySchema = z.object({
    name: req("Enter a category name"),
    vehicle_class: z.enum(["CAR", "TRUCK"]),
    body_type: req("Choose a body type"),
    seats: optInt,
    doors: optInt,
    payload_capacity_tonnes: optMoney,
    cargo_volume_m3: optMoney,
    transmission: req(),
    fuel_type: req(),
    description: opt,
});

const thisYear = new Date().getFullYear();

export const vehicleSchema = z.object({
    plate_number: req("Enter the plate number").transform((s) => s.toUpperCase()),
    vin: opt,
    make: req("Enter the make"),
    model: req("Enter the model"),
    year: z.coerce.number({ message: "Enter the year" }).int().min(1980, "Too old").max(thisYear + 1, "Not a valid year"),
    color: opt,
    branch_id: req("Choose the home branch"),
    category_id: req("Choose a category"),
    current_mileage: int(),
    fuel_tank_capacity_l: money("Enter the tank size"),
    current_fuel_level_pct: z.coerce.number().min(0).max(100),
    ownership_type: req(),
    purchase_cost: optMoney,
    annual_depreciation_rate: z.preprocess(blankToUndef, z.coerce.number().min(0).max(100).optional()),
});

export const documentSchema = z.object({
    document_type: req(),
    document_number: req("Enter the document number"),
    issue_date: optDate,
    expiry_date: date("Pick the expiry date"),
    file_url: opt,
    is_critical: z.boolean(),
    notes: opt,
});

export const statusOverrideSchema = z.object({
    new_status: req("Choose a status"),
    reason: req("A reason is required for manual status changes").min(5, "Explain the change in a few words"),
});

export const ratePlanSchema = z.object({
    name: req("Name the rate plan"),
    category_id: req("Choose a category"),
    vehicle_id: optId,
    currency: req(),
    hourly_rate: optMoney,
    daily_rate: money("Enter the daily rate"),
    weekly_rate: money("Enter the weekly rate"),
    monthly_rate: money("Enter the monthly rate"),
    included_km_per_day: int(),
    excess_km_rate: money(),
    fuel_policy: req(),
    refuel_surcharge_fee: money(),
    grace_period_minutes: int(),
    default_deposit_amount: money(),
    is_active: z.boolean(),
});


export const customerSchema = z.object({
    customer_type: req(),
    name: req("Enter the full name"),
    trade_name: opt,
    tin_number: optTin,
    phone,
    email: optEmail,
    national_id_or_passport: opt,
    driving_licence_number: opt,
    licence_expiry_date: optDate,
    licence_classes: opt,
    date_of_birth: optDate,
    marketing_consent: z.boolean().optional(),
    credit_limit: money(),
    is_tax_exempt: z.boolean(),
    consent: z.literal(true, { message: "The customer must agree to data processing (Rwanda Law 058/2021)" }),
});

export const customerEditSchema = customerSchema.omit({ consent: true });

export const riskSchema = z.object({
    risk_status: req(),
    risk_notes: req("Give the reason").min(5, "Explain the reason in a few words"),
});

export const customerDriverSchema = z.object({
    full_name: req("Enter the driver's name"),
    phone,
    licence_number: req("Enter the licence number"),
    licence_expiry_date: date("Pick the licence expiry"),
    licence_classes: opt,
});


export const bookingSchema = z
    .object({
        customer_id: req("Choose the customer"),
        category_id: req("Choose a category"),
        vehicle_id: optId,
        assigned_driver_id: optId,
        rental_type: req(),
        pickup_branch_id: req("Choose the pickup branch"),
        return_branch_id: optId,
        start_datetime: req("Pick the pickup time"),
        end_datetime: req("Pick the return time"),
        rate_plan_id: optId,
        source: req(),
        discount_amount: money(),
        required_deposit: money(),
        notes: opt,
        extras: z
            .array(
                z.object({
                    name: req("Name the extra"),
                    quantity: z.coerce.number().int().min(1),
                    unit_price: z.coerce.number().min(0),
                })
            )
            .default([]),
    })

    .refine((d) => new Date(d.end_datetime) > new Date(d.start_datetime), {
        message: "Return must be after pickup",
        path: ["end_datetime"],
    })
    .refine((d) => new Date(d.start_datetime) >= new Date(Date.now() - 15 * 60000), {
        message: "Bookings cannot start in the past",
        path: ["start_datetime"],
    });

export const cancelSchema = z.object({
    reason: req("A reason is required (RES-07)").min(3, "Give a short reason"),
    cancellation_fee: money(),
});

export const contractSchema = z.object({ assigned_driver_id: optId, terms: opt });

export const chargeSchema = z.object({
    line_type: req(),
    description: req("Describe the charge"),
    quantity: z.coerce.number().min(0.01, "At least 1"),
    unit_price: money("Enter the price"),
    tax_rate: z.coerce.number().min(0).max(100),
});

export const extendSchema = z.object({
    new_expected_return: req("Pick the new return time"),
    reason: opt,
});


export const tripSchema = z
    .object({
        truck_id: req("Choose the truck"),
        trailer_id: optId,
        driver_id: optId,
        customer_id: req("Choose the customer"),
        origin: req("Enter the origin"),
        destination: req("Enter the destination"),
        cargo_type: req(),
        cargo_weight_tonnes: z.coerce.number({ message: "Enter the weight" }).positive("Enter the weight"),
        cargo_volume_m3: optMoney,
        revenue: money("Enter the trip price"),
        planned_start: req("Pick the start"),
        planned_end: req("Pick the end"),
        stops: z
            .array(z.object({ location_name: req("Name the stop"), address: opt, planned_arrival: optDate }))
            .default([]),
    })
    .refine((d) => new Date(d.planned_end) > new Date(d.planned_start), {
        message: "End must be after start",
        path: ["planned_end"],
    });

export const tripCostSchema = z.object({
    cost_type: req(),
    amount: z.coerce.number({ message: "Enter the amount" }).positive("Enter the amount"),
    notes: opt,
});

export const podSchema = z.object({
    recipient_name: req("Who received the cargo?"),
    delivered_at: req("Pick the delivery time"),
});


export const workOrderSchema = z.object({
    vehicle_id: req("Choose the vehicle"),
    order_type: req(),
    garage_name: req("Enter the garage"),
    description: req("Describe the work"),
    parts_cost: money(),
    labour_cost: money(),
    start_date: date("Pick the start date"),
    estimated_completion_date: optDate,
    downtime_hours: int(),
});

export const workOrderUpdateSchema = z.object({
    status: req(),
    garage_name: req("Enter the garage"),
    parts_cost: money(),
    labour_cost: money(),
    actual_completion_date: optDate,
    downtime_hours: int(),
    odometer_at_service: optInt,
});

export const driverSchema = z.object({
    full_name: req("Enter the driver's name"),
    phone,
    email: optEmail,
    licence_number: req("Enter the licence number"),
    licence_classes: opt,
    licence_expiry_date: date("Pick the licence expiry"),
    date_of_birth: optDate,
    daily_rate: money(),
    branch_id: optId,
    password: z.preprocess(blankToUndef, password.optional()),
    status: opt,
});

export const damageSchema = z.object({
    vehicle_id: req("Choose the vehicle"),
    contract_id: optId,
    customer_id: optId,
    discovery_date: date(),
    damage_type: req(),
    location_on_vehicle: req("Where on the vehicle?"),
    severity: req(),
    estimated_repair_cost: money(),
    liability: req(),
});

export const incidentSchema = z.object({
    vehicle_id: req("Choose the vehicle"),
    incident_type: req(),
    incident_date: date(),
    location: req("Where did it happen?"),
    contract_id: optId,
    driver_id: optId,
    police_report_number: opt,
    fine_amount: money(),
    is_recharged_to_customer: z.boolean(),
    resolution_notes: opt,
});


export const invoiceSchema = z.object({
    customer_id: req("Choose the customer"),
    contract_id: optId,
    invoice_type: req(),
    issue_date: date(),
    due_date: optDate,
    notes: opt,
    lines: z
        .array(
            z.object({
                line_type: req(),
                description: req("Describe the line"),
                quantity: z.coerce.number().min(0.01),
                unit_price: z.coerce.number().min(0),
                tax_rate: z.coerce.number().min(0).max(100),
            })
        )
        .min(1, "Add at least one line"),
});

export const momoSchema = z.object({
    payment_method: req(),
    phone_number: phone,
    amount: z.coerce.number({ message: "Enter the amount" }).positive("Payments must be positive (BR-10)"),
    customer_email: z.email("The payment provider needs an email address"),
});

export const depositSchema = z.object({
    amount: z.coerce.number({ message: "Enter the amount" }).positive("Enter the amount"),
    payment_method: req(),
    notes: opt,
});

export const refundSchema = z.object({
    amount: z.coerce.number({ message: "Enter the amount" }).positive("Enter the amount"),
    reason: req("A reason is required").min(3, "Give a short reason"),
    refund_reference: opt,
});
