import { Construction } from 'lucide-react';
import Card from '../components/ui/Card.jsx';
import PageHeader from '../components/PageHeader.jsx';

// Placeholder for menu items whose screens arrive in a later step. The API behind them already works.
export default function ComingSoonPage({ title, step }) {
  return (
    <>
      <PageHeader eyebrow={`Step ${step}`} title={title} />
      <Card className="flex flex-col items-center px-6 py-16 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300">
          <Construction className="h-6 w-6" />
        </div>
        <h2 className="font-semibold text-white">This screen arrives in Step {step}</h2>
        <p className="mt-1 max-w-md text-sm text-muted">The server side is ready. The page that uses it is built in the next steps.</p>
      </Card>
    </>
  );
}
