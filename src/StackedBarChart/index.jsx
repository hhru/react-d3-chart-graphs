import React, { PureComponent } from 'react';
import { scaleBand, scaleLinear } from 'd3-scale';
import throttle from 'lodash.throttle';
import PropTypes from 'prop-types';

import Axes from 'src/Axes';
import BarDescription from 'src/Legends';
import ResponsiveWrapper from 'src/ResponsiveWrapper';
import StackedBars from 'src/StackedBars';

class Chart extends PureComponent {
    static propTypes = {
        handleBarHover: PropTypes.func,
        handleBarClick: PropTypes.func,
        paddingMultiplier: PropTypes.number,
        stackColors: PropTypes.object,
        data: PropTypes.array,
        axesProps: PropTypes.object,
        margins: PropTypes.shape({
            top: PropTypes.number,
            right: PropTypes.number,
            bottom: PropTypes.number,
            left: PropTypes.number,
        }),
        parentWidth: PropTypes.number,
    };

    xScale = scaleBand();
    yScale = scaleLinear();

    handleMouseMoveThrottled = throttle((item, event) => {
        const { handleBarHover } = this.props;

        if (!handleBarHover || item === this.cacheBarHovered) {
            return;
        }

        this.cacheBarHovered = item;
        handleBarHover(JSON.parse(item), event);
    }, 50);

    handleMouseMove = (event) => {
        this.handleMouseMoveThrottled(event.target.getAttribute('data-datum'), {
            clientX: event.clientX,
            clientY: event.clientY,
        });
    };

    handleBarClick = (event) => {
        this.props.handleBarClick(JSON.parse(event.target.getAttribute('data-datum')));
    };

    render() {
        const { data, paddingMultiplier, axesProps, stackColors, margins } = this.props;
        const { legend, padding, ticksCount, tickFormat } = axesProps;
        const defaultPaddingMultiplier = 0;
        const defaultMargins = { top: 10, right: 10, bottom: 150, left: 80 };
        const canvasMargins = margins || defaultMargins;
        const svgDimensions = {
            width: Math.max(this.props.parentWidth, 300),
            height: 500,
        };

        let maxValue = Math.max(
            ...this.props.data.reduce((stack, datum) => {
                stack.push(
                    datum.values.reduce((result, item) => {
                        return result + item.value;
                    }, 0)
                );

                return stack;
            }, [])
        );

        if (!isFinite(maxValue)) {
            maxValue = 0;
        }

        const indexedData = data.map((datum, index) => ({ ...datum, index }));

        const xScale = this.xScale
            .padding(paddingMultiplier || defaultPaddingMultiplier)
            .domain(indexedData.map((d) => d.index))
            .range([canvasMargins.left, svgDimensions.width - canvasMargins.right]);

        const yScale = this.yScale
            .domain([0, maxValue])
            .range([svgDimensions.height - canvasMargins.bottom, canvasMargins.top])
            .nice(4);

        const tickFormatWrapper = {
            xAxis(index) {
                if (tickFormat && typeof tickFormat.xAxis === 'function') {
                    return tickFormat.xAxis(data[index].titleBar);
                }
                return data[index].titleBar;
            },
            yAxis: tickFormat && (tickFormat.yAxis ? tickFormat.yAxis : undefined),
        };

        return (
            <div>
                <BarDescription stackColors={stackColors} left={canvasMargins.left} />
                <svg
                    onMouseMove={this.props.handleBarHover ? this.handleMouseMove : undefined}
                    onClick={this.props.handleBarClick ? this.handleBarClick : undefined}
                    width={svgDimensions.width}
                    height={svgDimensions.height}
                    style={{ overflow: 'overlay' }}
                >
                    <Axes
                        scales={{ xScale, yScale }}
                        padding={padding}
                        margins={canvasMargins}
                        ticksCount={ticksCount}
                        tickFormat={tickFormatWrapper}
                        svgDimensions={svgDimensions}
                        legend={legend}
                    />
                    <StackedBars
                        scales={{ xScale, yScale }}
                        isClickable={!!this.props.handleBarClick}
                        margins={canvasMargins}
                        data={indexedData}
                        maxValue={maxValue}
                        stackColors={stackColors}
                        svgDimensions={svgDimensions}
                    />
                </svg>
            </div>
        );
    }
}

const responsiveWrapper = ResponsiveWrapper(Chart);
export default responsiveWrapper;
