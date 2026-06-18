import { Flex, InputNumber, Typography } from 'antd';
import type { ChangeEvent } from 'react';
import type { ICoordProps } from '../../Models';

/**
 * Виджет изменения числовой координаты.
 */
const Coord = ({ label, onInput, value }: ICoordProps) => {
    return (
        <Flex align="center" className="editor-widget-row" justify="space-between">
            <Typography.Text>{label}</Typography.Text>
            <InputNumber
                onChange={(nextValue) => {
                    const syntheticEvent = {
                        target: { value: String(nextValue ?? 0) }
                    } as ChangeEvent<HTMLInputElement>;
                    onInput(syntheticEvent);
                }}
                className="editor-widget-control"
                value={value}
            />
        </Flex>
    );
};

export default Coord;
