import { Button, Card, Stack, Typography } from '@mui/material';
import { type ReactNode, useId } from 'react';
import { Link as RouterLink } from 'react-router';
import { toLowerCase } from '@/utils/toLowerCase.ts';
import styles from './ReviewSection.module.css';

type Props = {
  children: ReactNode;
  // While the application is sending, Edit can't open another screen.
  disabled: boolean;
  // The screen these answers came from, opened by Edit.
  editTo: string;
  title: string;
};

// One screen's answers on Review, in an outlined card under that screen's name, with an Edit link
// back to it. Its name starts with the visible word, so voice control works ("Edit about you", WCAG 2.5.3).
export const ReviewSection = ({ children, disabled, editTo, title }: Props) => {
  const id = useId();

  return (
    <Card
      aria-labelledby={id}
      className={styles.section}
      component='section'
      variant='outlined'
    >
      <Stack spacing={2} useFlexGap>
        <Stack className={styles.header} direction='row' spacing={2} useFlexGap>
          <Typography component='h2' id={id} variant='h5'>
            {title}
          </Typography>
          <Button
            aria-label={`Edit ${toLowerCase(title)}`}
            className={styles.edit}
            component={RouterLink}
            disabled={disabled}
            to={editTo}
          >
            Edit
          </Button>
        </Stack>
        {children}
      </Stack>
    </Card>
  );
};
