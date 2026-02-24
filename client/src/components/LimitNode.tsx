import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';

export default memo(({ data, isConnectable }: any) => {
  return (
    <div className="limit-node" style={{ border: '1px solid #777', padding: '10px', borderRadius: '5px', background: '#ffeecb' }}>
      <Handle
        type="target"
        position={Position.Top}
        isConnectable={isConnectable}
      />
      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>Limit</div>
      <div>
        <label style={{display: 'block', fontSize: '10px'}}>Max items:</label>
        <input 
          className="nodrag" 
          type="number" 
          defaultValue={data.limit || 10} 
          onChange={(evt) => data.onLimitChange(parseInt(evt.target.value))}
          style={{ width: '100%' }}
        />
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        isConnectable={isConnectable}
      />
    </div>
  );
});
