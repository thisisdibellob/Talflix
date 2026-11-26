import React from 'react';
import { AuthProvider } from './AuthProvider';
import { MemberMapsProvider } from './MemberMapsProvider';
import { ProfileProvider } from './ProfileProvider';

/** AuthProvider가 나머지 둘을 사용하므로 가장 안쪽에 둔다. */
export function AppProviders({ children }: React.PropsWithChildren) {
  return (
    <MemberMapsProvider>
      <ProfileProvider>
        <AuthProvider>{children}</AuthProvider>
      </ProfileProvider>
    </MemberMapsProvider>
  );
}
