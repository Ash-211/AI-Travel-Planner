import { ImageResponse } from 'next/og';

export const size = {
  width: 32,
  height: 32,
};

export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'black',
          borderRadius: '8px',
        }}
      >
        <div style={{ fontSize: 20, transform: 'translateY(-2px)' }}>✈️</div>
      </div>
    ),
    { ...size }
  );
}
