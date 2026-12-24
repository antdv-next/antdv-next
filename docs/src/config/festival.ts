/**
 * 节日彩蛋对应的 GitHub 讨论帖编号，评论会作为留言和愿望展示，每年可以沿用同一个帖子。
 * 换帖子时，站点服务器 nginx 里 /festival/comments/ 的编号也要一起改。
 * 填 0 表示没有讨论帖：页面不出现留言入口，其余照常。
 */
export const FESTIVAL_DISCUSSIONS = {
  christmas: 1387,
  newYear: 1388,
}
