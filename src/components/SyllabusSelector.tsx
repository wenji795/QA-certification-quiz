'use client'

import type { SyllabusNode } from '@/core/types/exam';

interface SyllabusSelectorProps {
  syllabus: SyllabusNode;
  selectedNodeId: string | null;
  onSelect: (nodeId: string | null) => void;
}

export function SyllabusSelector({
  syllabus,
  selectedNodeId,
  onSelect,
}: SyllabusSelectorProps) {
  const renderNode = (node: SyllabusNode, level: number = 0): React.ReactNode => {
    const isSelected = selectedNodeId === node.id;
    const hasChildren = node.children && node.children.length > 0;

    return (
      <div key={node.id} className={level > 0 ? 'ml-6 mt-2' : ''}>
        <label className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-2 rounded">
          <input
            type="radio"
            name="syllabus-node"
            checked={isSelected}
            onChange={() => onSelect(node.id)}
            className="w-4 h-4"
          />
          <span className="font-medium">
            {node.title.en} / {node.title.zh}
          </span>
        </label>
        {hasChildren && (
          <div className="mt-2">
            {node.children!.map((child) => renderNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-2">
      <label className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-2 rounded">
        <input
          type="radio"
          name="syllabus-node"
          checked={selectedNodeId === null}
          onChange={() => onSelect(null)}
          className="w-4 h-4"
        />
        <span className="font-medium text-gray-600">
          All Topics / 所有主题
        </span>
      </label>
      {renderNode(syllabus)}
    </div>
  );
}
