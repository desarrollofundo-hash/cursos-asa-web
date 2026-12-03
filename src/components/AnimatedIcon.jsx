import Lottie from "lottie-react";

const AnimatedIcon = ({
  animation,
  size = 48,
  loop = true,
  autoplay = true,
  className = "",
  style = {},
  onComplete,
}) => {
  return (
    <Lottie
      animationData={animation}
      loop={loop}
      autoplay={autoplay}
      className={className}
      style={{
        width: size,
        height: size,
        ...style,
      }}
      onComplete={onComplete}
    />
  );
};

export default AnimatedIcon;
