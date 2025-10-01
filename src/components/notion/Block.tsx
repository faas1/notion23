import { useRef, useState, useEffect } from 'react';
import { useNotionStore } from '@/stores/notionStore';
import { BlockMenu } from './BlockMenu';
import DOMPurify from 'dompurify';
import { CalloutBlock } from './blocks/CalloutBlock';
import { ToggleBlock } from './blocks/ToggleBlock';
import { ImageBlock } from './blocks/ImageBlock';
import { VideoBlock } from './blocks/VideoBlock';
import { CodeBlockAdvanced } from './blocks/CodeBlockAdvanced';
import { QuoteBlock } from './blocks/QuoteBlock';
import { DividerBlock } from './blocks/DividerBlock';
import { BookmarkBlock } from './blocks/BookmarkBlock';
import { FileBlock } from './blocks/FileBlock';
import { AudioBlock } from './blocks/AudioBlock';
import { EquationBlock } from './blocks/EquationBlock';
import { RichTextToolbar } from './RichTextToolbar';
import { cn } from '@/lib/utils';
import type { Block as BlockType } from '@/types/notion';
import { Checkbox } from '@/components/ui/checkbox';
import { GripVertical, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRichText } from '@/hooks/use-rich-text';

interface BlockProps {
  block: BlockType;
}

export const Block = ({ block }: BlockProps) => {
  const { updateBlock, deleteBlock, moveBlockUp, moveBlockDown, addBlock } = useNotionStore();
  const contentRef = useRef<HTMLDivElement>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 });
  const { handleKeyDown: handleRichTextKeyDown, toggleFormat } = useRichText();

  useEffect(() => {
    if (contentRef.current) {
      const sanitizedContent = DOMPurify.sanitize(block.content || '', {
        ALLOWED_TAGS: ['b', 'i', 'u', 's', 'strong', 'em', 'strike', 'code', 'a'],
        ALLOWED_ATTR: ['href', 'class']
      });
      contentRef.current.innerHTML = sanitizedContent;
    }
  }, [block.id, block.content]);

  const checkMarkdownShortcuts = (text: string) => {
    const shortcuts: Array<{ pattern: RegExp; type: BlockType['type']; removePrefix?: boolean }> = [
      { pattern: /^###\s/, type: 'h3', removePrefix: true },
      { pattern: /^##\s/, type: 'h2', removePrefix: true },
      { pattern: /^#\s/, type: 'h1', removePrefix: true },
      { pattern: /^[*-]\s/, type: 'bullet', removePrefix: true },
      { pattern: /^1\.\s/, type: 'numbered', removePrefix: true },
      { pattern: /^\[\s?\]\s/, type: 'todo', removePrefix: true },
      { pattern: /^>\s/, type: 'quote', removePrefix: true },
      { pattern: /^```/, type: 'code', removePrefix: true },
      { pattern: /^---$/, type: 'divider', removePrefix: true },
    ];

    for (const shortcut of shortcuts) {
      if (shortcut.pattern.test(text)) {
        if (shortcut.removePrefix && contentRef.current) {
          const newContent = text.replace(shortcut.pattern, '');
          contentRef.current.textContent = newContent;
        }
        updateBlock(block.id, { type: shortcut.type, content: contentRef.current?.textContent || '' });
        return true;
      }
    }
    return false;
  };

  const handleContentChange = () => {
    if (contentRef.current) {
      const textContent = contentRef.current.textContent || '';
      
      if (checkMarkdownShortcuts(textContent)) {
        setTimeout(() => contentRef.current?.focus(), 0);
        return;
      }

      const rawHTML = contentRef.current.innerHTML || '';
      const sanitizedHTML = DOMPurify.sanitize(rawHTML, {
        ALLOWED_TAGS: ['b', 'i', 'u', 's', 'strong', 'em', 'strike', 'code', 'a'],
        ALLOWED_ATTR: ['href', 'class']
      });
      updateBlock(block.id, { content: sanitizedHTML });

      // Check for slash command
      if (textContent.startsWith('/')) {
        const rect = contentRef.current.getBoundingClientRect();
        setMenuPosition({ x: rect.left, y: rect.bottom });
        setShowMenu(true);
      } else {
        setShowMenu(false);
      }
    }
  };

  // Renderizar blocos especiais
  if (block.type === 'callout') {
    return <CalloutBlock block={block} />;
  }

  if (block.type === 'toggle') {
    return <ToggleBlock block={block} />;
  }

  if (block.type === 'image') {
    return <ImageBlock block={block} />;
  }

  if (block.type === 'video') {
    return <VideoBlock block={block} />;
  }

  if (block.type === 'code') {
    return <CodeBlockAdvanced block={block} />;
  }

  if (block.type === 'quote') {
    return <QuoteBlock block={block} />;
  }

  if (block.type === 'divider') {
    return <DividerBlock block={block} />;
  }

  if (block.type === 'bookmark') {
    return <BookmarkBlock block={block} />;
  }

  if (block.type === 'file') {
    return <FileBlock block={block} />;
  }

  if (block.type === 'audio') {
    return <AudioBlock block={block} />;
  }

  if (block.type === 'equation') {
    return <EquationBlock block={block} />;
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    handleRichTextKeyDown(e);

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      addBlock();
      setShowMenu(false);
    }

    if (e.key === 'Backspace' && !block.content) {
      e.preventDefault();
      deleteBlock(block.id);
    }

    if (e.key === 'Escape') {
      setShowMenu(false);
    }
  };

  const handleMenuSelect = (newType: string) => {
    updateBlock(block.id, { type: newType as BlockType['type'], content: '' });
    setShowMenu(false);
    setTimeout(() => contentRef.current?.focus(), 0);
  };

  const getBlockClassName = () => {
    const baseClass = 'outline-none min-h-[28px] py-1 px-0.5';
    
    switch (block.type) {
      case 'h1':
        return cn(baseClass, 'text-3xl font-bold mt-6 mb-2');
      case 'h2':
        return cn(baseClass, 'text-2xl font-bold mt-4 mb-1');
      case 'h3':
        return cn(baseClass, 'text-xl font-bold mt-3 mb-1');
      case 'bullet':
        return cn(baseClass, 'pl-6 relative before:content-["•"] before:absolute before:left-2');
      case 'numbered':
        return cn(baseClass, 'pl-6');
      default:
        return baseClass;
    }
  };

  if (block.type === 'todo') {
    return (
      <div
        className="relative group flex items-start gap-2 py-1 notion-hover rounded px-1"
        onMouseEnter={() => setShowActions(true)}
        onMouseLeave={() => setShowActions(false)}
      >
        <div className={cn(
          'absolute left-0 top-1 -translate-x-full flex items-center gap-1 pr-2 opacity-0 group-hover:opacity-100 transition-opacity',
          showActions && 'opacity-100'
        )}>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0"
            onClick={() => deleteBlock(block.id)}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0"
            onClick={() => moveBlockUp(block.id)}
          >
            <ArrowUp className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0"
            onClick={() => moveBlockDown(block.id)}
          >
            <ArrowDown className="h-3 w-3" />
          </Button>
        </div>
        
        <Checkbox
          checked={block.checked}
          onCheckedChange={(checked) => updateBlock(block.id, { checked: !!checked })}
          className="mt-1.5"
        />
        <div
          ref={contentRef}
          contentEditable
          suppressContentEditableWarning
          onInput={handleContentChange}
          onKeyDown={handleKeyDown}
          className={cn(
            'flex-1 outline-none min-h-[28px]',
            block.checked && 'line-through text-muted-foreground'
          )}
          data-placeholder="To-do"
          data-notion-block-editor="true"
        />
        {showMenu && (
          <BlockMenu
            position={menuPosition}
            onSelect={handleMenuSelect}
            onClose={() => setShowMenu(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className="relative group notion-hover rounded px-1"
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div className={cn(
        'absolute left-0 top-1 -translate-x-full flex items-center gap-1 pr-2 opacity-0 group-hover:opacity-100 transition-opacity',
        showActions && 'opacity-100'
      )}>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 w-6 p-0 cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="h-3 w-3" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 w-6 p-0"
          onClick={() => deleteBlock(block.id)}
        >
          <Trash2 className="h-3 w-3" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 w-6 p-0"
          onClick={() => moveBlockUp(block.id)}
        >
          <ArrowUp className="h-3 w-3" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 w-6 p-0"
          onClick={() => moveBlockDown(block.id)}
        >
          <ArrowDown className="h-3 w-3" />
        </Button>
      </div>
      
      <div
        ref={contentRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleContentChange}
        onKeyDown={handleKeyDown}
        className={getBlockClassName()}
        data-placeholder='Digite "/" para comandos'
        data-notion-block-editor="true"
      />
      
      {showMenu && (
        <BlockMenu
          position={menuPosition}
          onSelect={handleMenuSelect}
          onClose={() => setShowMenu(false)}
          searchQuery={block.content}
        />
      )}
      
      <RichTextToolbar onFormat={toggleFormat} />
    </div>
  );
};
