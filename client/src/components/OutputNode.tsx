import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';

export default memo(({ isConnectable }: any) => {
  return (
    <div className="output-node" style={{ border: '1px solid #777', padding: '10px', borderRadius: '5px', background: '#dfd' }}>
      <Handle
        type="target"
        position={Position.Top}
        isConnectable={isConnectable}
      />
      <div style={{ fontWeight: 'bold' }}>Output</div>
      <div style={{ fontSize: '10px' }}>Final Result</div>
    </div>
  );
});
