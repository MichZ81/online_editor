import { Flex, Select, Typography } from 'antd';
import type { IStrokeProps } from '../../../Models';

const strokeOptions = [
    { label: '1px', value: 1 },
    { label: '2px', value: 2 },
    { label: '3px', value: 3 },
    { label: '4px', value: 4 }
];

/**
 * Виджет выбора толщины/радиуса линии.
 */
const Stroke = ({ label, onSelect, value }: IStrokeProps) => {
    return (
        <Flex align="center" className="editor-widget-row" justify="space-between">
            <Typography.Text>{label}</Typography.Text>
            <Select
                onChange={(nextValue) => {
                    const syntheticEvent = {
                        currentTarget: { value: String(nextValue) }
                    } as unknown as Event;
                    onSelect(syntheticEvent);
                }}
                options={strokeOptions}
                className="editor-widget-control"
                value={value}
            />
        </Flex>
    );
};

export default Stroke;
