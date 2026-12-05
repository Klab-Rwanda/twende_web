import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import { useCustomer } from "../../hooks/queries.js";
import { Card, PageHeader } from "../../components/ui/Display.jsx";
import { ErrorState, Spinner } from "../../components/ui/Feedback.jsx";
import CustomerQuickForm from "./CustomerQuickForm.jsx";

export default function CustomerForm() {
    const { id } = useParams();
    const navigate = useNavigate();
    const customer = useCustomer(id);
    if (id && customer.isLoading) return <Spinner />;
    if (id && customer.isError) return <ErrorState error={customer.error} onRetry={customer.refetch} />;
    return (
        <div className="mx-auto max-w-3xl">
            <Link to={id ? `/customers/${id}` : "/customers"} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
                <ArrowLeftIcon className="size-4" /> {id ? "Customer" : "Customers"}
            </Link>
            <PageHeader overline="Customers" title={id ? `Edit ${customer.data.name}` : "Register customer"} />
            <Card>
                <CustomerQuickForm
                    customer={id ? customer.data : undefined}
                    onCreated={(c) => navigate(`/customers/${c.id}`)}
                    onCancel={() => navigate(id ? `/customers/${id}` : "/customers")}
                />
            </Card>
        </div>
    );
}
