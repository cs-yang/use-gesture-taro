// WeChat's ScrollView swallows touchmove while scrolling natively, so weapp
// delegates pull-down to the native refresher; H5 keeps the gesture path.
export const USE_NATIVE_REFRESHER = process.env.TARO_ENV === 'weapp'
