import { ButtonLink } from "../components/ui/Button.jsx";
import { RoadDashes } from "../components/ui/Display.jsx";

export default function NotFound() {
    return (
        <div className="flex flex-col items-center py-20 text-center">
            <p className="t-overline text-muted">404</p>
            <h1 className="t-h1 mt-2">This road doesn't go anywhere</h1>
            <p className="mt-2 text-muted">The page you opened doesn't exist or has moved.</p>
            <RoadDashes className="my-8" count={5} />
            <ButtonLink to="/" variant="secondary">Back to dashboard</ButtonLink>
        </div>
    );
}
