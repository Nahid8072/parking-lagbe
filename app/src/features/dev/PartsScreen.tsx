import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { iconShapes, type IconName } from '@/components/browser/iconShapes';
import { Icon } from '@/components/browser/Icon';
import { ActionBar } from '@/components/ui/ActionBar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { EmptyState, ErrorState } from '@/components/ui/Message';
import { OfflineMessage } from '@/components/ui/OfflineBar';
import { Page } from '@/components/ui/Page';
import { Select } from '@/components/ui/Select';
import { Sheet } from '@/components/ui/Sheet';
import { Skeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { StatusBadge, statuses } from '@/components/ui/StatusBadge';
import { ToastCard } from '@/components/ui/ToastCard';
import { Txt } from '@/components/ui/Txt';
import { formatBDT, formatDhaka } from '@/lib/format';
import { toast } from '@/lib/toast';
import { space, textStyles } from '@/theme';

const longName = 'Bashundhara Residential Area Block D Underground Parking';
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const noop = () => {};

const vehicles = [
  { value: 'car', label: 'Car', note: 'Up to 5 seats' },
  { value: 'bike', label: 'Motorcycle' },
  { value: 'long', label: longName, note: 'A long name must wrap and stay readable' },
  { value: 'truck', label: 'Truck', note: 'Not allowed here', disabled: true },
];

/** Every shared part in every state. For people and for the automatic screen check. */
export default function PartsScreen() {
  const [vehicle, setVehicle] = useState<string>();
  const [chip, setChip] = useState('now');
  const [open, setOpen] = useState<'sheet' | 'long' | 'nested' | 'dialog'>();
  const close = () => setOpen(undefined);

  return (
    <Page title="Parts" bar={<ActionBar total={formatBDT('125000.50')} note="3 hours" label="Book now" onPress={() => wait(1500)} />}>
      <Part name="Text">
        {(Object.keys(textStyles) as (keyof typeof textStyles)[]).map((v) => (
          <Txt key={v} variant={v}>
            {v}: {longName}
          </Txt>
        ))}
        <Txt variant="cardTitle" numberOfLines={2}>
          {longName}, {longName}, {longName}
        </Txt>
      </Part>

      <Part name="Money and time">
        <Txt>{formatBDT('60.00')} per hour</Txt>
        <Txt>{formatDhaka('2026-12-31T18:30:00Z')}</Txt>
      </Part>

      <Part name="Buttons">
        <Button full label="Primary" onPress={() => wait(1500)} />
        <Button full label="Secondary" variant="secondary" icon="map-pin" onPress={noop} />
        <Button full label="Danger" variant="danger" onPress={noop} />
        <Button full label="Plain" variant="plain" onPress={noop} />
        <Button full label="Disabled" disabled />
        <Button full label="Loading" loading />
        <Button full label="Loading secondary" variant="secondary" loading />
        <Button label="Link" href="/bookings" />
        <Button full label={`Get directions to ${longName}`} icon="map" onPress={noop} />
        <Row>
          <IconButton icon="bell" label="Notifications" onPress={noop} />
          <IconButton icon="x" label="Close" disabled onPress={noop} />
          <Spinner />
        </Row>
      </Part>

      <Part name="Chips">
        <Row>
          <Chip label="Now" selected={chip === 'now'} onPress={() => setChip('now')} />
          <Chip label="In 1 hour" icon="clock" selected={chip === 'hour'} onPress={() => setChip('hour')} />
          <Chip label="Closed" disabled onPress={noop} />
          <Chip label={longName} onPress={noop} />
        </Row>
      </Part>

      <Part name="Fields">
        <Input label="Search" kind="search" icon="search" placeholder="Area or location" />
        <Input label="Email" kind="email" hint="We send your receipts here" />
        <Input label="Price per hour" kind="amount" prefix="৳" error="Enter a valid hourly price" defaultValue="0" />
        <Input label="Password" kind="current-password" defaultValue="example" />
        <Input label="Disabled" disabled defaultValue="Cannot be changed" />
        <Input label="Notes" multiline defaultValue={longName} />
        <Select label="Vehicle" options={vehicles} value={vehicle} onChange={setVehicle} />
        <Select label="Vehicle, chosen" options={vehicles} value="long" onChange={noop} hint="Shown to the owner" />
        <Select label="Vehicle, with an error" options={vehicles} onChange={noop} error="Choose a vehicle" />
        <Select label="Vehicle, disabled" options={vehicles} onChange={noop} disabled />
      </Part>

      <Part name="Status">
        <Row>
          {statuses.map((s) => (
            <StatusBadge key={s} status={s} />
          ))}
          <StatusBadge status="available" label="3 spaces left" />
        </Row>
      </Part>

      <Part name="Cards">
        <Card>
          <Txt variant="cardTitle">{longName}</Txt>
          <Txt variant="small" color="secondaryText">
            A card that only shows something
          </Txt>
        </Card>
        <Card href="/bookings">
          <Txt variant="cardTitle">A card that is a link</Txt>
          <StatusBadge status="confirmed" />
        </Card>
      </Part>

      <Part name="Sheets and dialogs">
        <Button full variant="secondary" label="Open sheet" onPress={() => setOpen('sheet')} />
        <Button full variant="secondary" label="Open long sheet" onPress={() => setOpen('long')} />
        <Button full variant="secondary" label="Open dialog" onPress={() => setOpen('dialog')} />
        <Sheet open={open === 'sheet' || open === 'nested'} onClose={close} title="Short sheet">
          <Input label="Name" />
          <Button full variant="danger" label="Cancel booking" onPress={() => setOpen('nested')} />
        </Sheet>
        <Sheet open={open === 'long'} onClose={close} title={longName} footer={<Button full label="Done" onPress={close} />}>
          {Array.from({ length: 30 }, (_, i) => (
            <Txt key={i}>
              {i + 1}. {longName}
            </Txt>
          ))}
        </Sheet>
        <ConfirmDialog
          open={open === 'dialog' || open === 'nested'}
          onClose={() => setOpen(open === 'nested' ? 'sheet' : undefined)}
          title="Cancel this booking?"
          message={`Your place at ${longName} will be given to someone else.`}
          confirmLabel="Cancel booking"
          cancelLabel="Keep booking"
          danger
          onConfirm={async () => {
            await wait(800);
            close();
          }}
        />
      </Part>

      <Part name="Messages">
        <Row>
          <Button variant="secondary" label="Success" onPress={() => toast.success('Booking confirmed')} />
          <Button variant="secondary" label="Error" onPress={() => toast.error(`Could not save ${longName}`)} />
        </Row>
        <ToastCard tone="success" text="Booking confirmed" onClose={noop} />
        <ToastCard tone="danger" text={`Could not save ${longName}. Please try again.`} onClose={noop} />
        <ToastCard tone="info" text="Payment is being verified" onClose={noop} />
        <OfflineMessage />
      </Part>

      <Part name="Loading">
        {/* Not marked as busy: the screen check waits until nothing is. */}
        <Card>
          <Skeleton height={24} width="70%" />
          <Skeleton />
          <Skeleton width={40} height={40} round />
        </Card>
      </Part>

      <Part name="Empty and error">
        <Card>
          <EmptyState title="No bookings yet" text="Your bookings will show here." action={{ label: 'Find parking', href: '/map' }} />
        </Card>
        <Card>
          <ErrorState onRetry={() => wait(1000)} />
        </Card>
      </Part>

      <Part name="Icons">
        <Row>
          {(Object.keys(iconShapes) as IconName[]).map((name) => (
            <Icon key={name} name={name} />
          ))}
        </Row>
      </Part>
    </Page>
  );
}

function Part({ name, children }: { name: string; children: ReactNode }) {
  return (
    <View style={styles.part}>
      <Txt variant="heading" headingLevel={2}>
        {name}
      </Txt>
      {children}
    </View>
  );
}

const Row = ({ children }: { children: ReactNode }) => <View style={styles.row}>{children}</View>;

const styles = StyleSheet.create({
  part: { gap: space.md, paddingTop: space.lg },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
});
