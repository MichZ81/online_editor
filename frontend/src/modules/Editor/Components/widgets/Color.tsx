import { BgColorsOutlined } from '@ant-design/icons';
import { Button, ColorPicker, Flex, Typography } from 'antd';
import { useEffect } from 'react';
import type { IColorProps } from '../../Models';
import { useEditorStore } from '../../store/editorStore';

/**
 * Виджет выбора цвета.
 */
const Color = ({ label, onChange, value }: IColorProps) => {
    const currentEditor = useEditorStore((state) => state.editor);

    useEffect(() => {
        return () => {
            currentEditor?.stage?.fire?.('click');
        };
    }, [currentEditor]);

    return (
        <Flex align="center" className="editor-widget-row" justify="space-between">
            <Typography.Text>{label}</Typography.Text>
            <ColorPicker
                defaultValue={typeof value === 'string' ? value : '#000000'}
                onChangeComplete={(color) => onChange(color.toHexString())}
            >
                <Button icon={<BgColorsOutlined />} type="default" />
            </ColorPicker>
        </Flex>
    );
};

export default Color;
