export default defineAppConfig({
  pages: [
    'pages/index/index',
    'pages/tabs/index',
    'pages/pull-list/index',
    'pages/refresh-task/index',
    'pages/standalone-pull/index',
    'pages/standalone-swipe/index',
    'pages/native-refresher/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#ffffff',
    navigationBarTitleText: 'use-gesture',
    navigationBarTextStyle: 'black'
  }
})
