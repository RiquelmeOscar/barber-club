export type Photo = 'mirror' | 'chair' | 'lamps' | 'wall' | 'kit' | 'tools';

/**
 * The barbershop behind a page: one real photo per screen (credits in design-system/FOTOS.md). On a
 * phone it stays inside the header; on a wide screen it is the background of the whole page. The
 * light of the mirror takes the color each shop chose (--shop). The styles load only the size in use.
 */
export const Scene = ({ photo }: { photo: Photo }) => (
  <div className={`scene ${photo}`} aria-hidden="true">
    <div className="shot">{photo === 'mirror' && <i className="glow" />}</div>
  </div>
);
