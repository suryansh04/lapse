import { Link } from 'react-router';
import { PageContainer } from '@/components/PageContainer';
import { StatusMessage } from '@/components/StatusMessage';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <PageContainer>
      <StatusMessage
        title="Page not found"
        description="The page does not exist, or the link is old."
        action={
          <Button asChild variant="secondary">
            <Link to="/">Go to the dashboard</Link>
          </Button>
        }
      />
    </PageContainer>
  );
}
