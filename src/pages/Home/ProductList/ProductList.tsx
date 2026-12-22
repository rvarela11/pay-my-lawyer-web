import { Grid, Typography } from '@mui/material';
import styles from './ProductList.module.css';
import { PRODUCTS } from './products.ts';

export const ProductList = () => (
  <ul className={styles.list} role='list'>
    {PRODUCTS.map(({ description, name }) => (
      <li key={name} className={styles.row}>
        <Grid
          className={styles.columns}
          columnSpacing={3}
          container
          rowSpacing={1}
        >
          <Grid size={{ lg: 7, xs: 12 }}>
            <Typography component='h3' variant='h3'>
              {name}
            </Typography>
          </Grid>
          <Grid size={{ lg: 5, xs: 12 }}>
            <Typography>{description}</Typography>
          </Grid>
        </Grid>
      </li>
    ))}
  </ul>
);
