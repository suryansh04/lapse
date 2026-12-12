import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useUpdateUser, useUsers } from '@/api/users';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { FormError } from '@/components/forms/FormError';
import { PageContainer } from '@/components/PageContainer';
import { Pagination } from '@/components/Pagination';
import { PageHeader } from '@/components/PageHeader';
import { StatusMessage } from '@/components/StatusMessage';
import { AddUserDialog } from '@/components/team/AddUserDialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAuth } from '@/hooks/useAuth';
import { initialsOf } from '@/lib/format';
import { PAGE_SIZE } from '@/lib/pagination';
import { cn } from '@/lib/utils';

function UserActions({ user }) {
  // Two mutations, so an error from a row button never shows in the dialog, and the reverse.
  const updateUser = useUpdateUser();
  const deactivateUser = useUpdateUser();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const nextRole = user.role === 'admin' ? 'member' : 'admin';

  if (!user.isActive) {
    return (
      <div className="flex flex-col items-end gap-2">
        <FormError error={updateUser.error} />
        <Button
          variant="secondary"
          size="sm"
          disabled={updateUser.isPending}
          onClick={() => updateUser.mutate({ userId: user.id, changes: { isActive: true } })}
        >
          Reactivate
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <FormError error={updateUser.error} />
      <div className="flex justify-end gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={updateUser.isPending}
          onClick={() => updateUser.mutate({ userId: user.id, changes: { role: nextRole } })}
        >
          Make {nextRole}
        </Button>
        <Button variant="outline" size="sm" onClick={() => setIsConfirmOpen(true)}>
          Deactivate
        </Button>
        <ConfirmDialog
          open={isConfirmOpen}
          onOpenChange={setIsConfirmOpen}
          title={`Deactivate ${user.name}?`}
          description="They are logged out at once. Their items become unowned, so every admin gets those alerts."
          confirmLabel="Deactivate"
          isPending={deactivateUser.isPending}
          error={deactivateUser.error}
          onConfirm={() =>
            deactivateUser.mutate(
              { userId: user.id, changes: { isActive: false } },
              { onSuccess: () => setIsConfirmOpen(false) },
            )
          }
        />
      </div>
    </div>
  );
}

export function TeamPage() {
  const { user: currentUser, isAdmin } = useAuth();
  const [page, setPage] = useState(1);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const { data, isPending, isError, error } = useUsers({ page, limit: PAGE_SIZE });

  return (
    <PageContainer>
      <PageHeader title="Team" description="The people who own items and get alerts.">
        {isAdmin ? (
          <Button className="h-10 gap-2 px-3.5" onClick={() => setIsAddOpen(true)}>
            <UserPlus className="size-5" />
            Add person
          </Button>
        ) : null}
      </PageHeader>

      {isError ? (
        <StatusMessage tone="error" title="Could not load the team" description={error.message} />
      ) : (
        <div className="flex flex-col gap-5">
          <Table className="min-w-180">
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                {isAdmin ? <TableHead className="text-right">Actions</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (
                <TableRow>
                  <TableCell colSpan={isAdmin ? 4 : 3} className="text-muted-foreground">
                    Loading…
                  </TableCell>
                </TableRow>
              ) : (
                data.data.map((user) => (
                  <TableRow key={user.id} className={cn(!user.isActive && 'opacity-60')}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-9">
                          <AvatarFallback className="bg-primary/10 text-sm font-medium text-primary">
                            {initialsOf(user.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {user.name}
                            {user.id === currentUser.id ? (
                              <span className="text-muted-foreground"> (you)</span>
                            ) : null}
                          </p>
                          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="capitalize">{user.role}</TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          'inline-flex rounded-xl px-3 py-1 text-sm font-medium',
                          user.isActive
                            ? 'bg-success/10 text-success'
                            : 'bg-secondary text-muted-foreground',
                        )}
                      >
                        {user.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </TableCell>
                    {isAdmin ? (
                      <TableCell className="text-right">
                        {/* The API does not let admins change their own role or deactivate themselves. */}
                        {user.id === currentUser.id ? null : <UserActions user={user} />}
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {data && data.meta.total > 0 ? (
            <Pagination
              page={data.meta.page}
              totalPages={data.meta.totalPages}
              total={data.meta.total}
              shownCount={data.data.length}
              onPageChange={setPage}
            />
          ) : null}
        </div>
      )}

      <AddUserDialog open={isAddOpen} onOpenChange={setIsAddOpen} />
    </PageContainer>
  );
}
